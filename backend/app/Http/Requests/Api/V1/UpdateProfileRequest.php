<?php

namespace App\Http\Requests\Api\V1;

use App\Support\IdentifierNormalizer;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => IdentifierNormalizer::normalizeEmail((string) $this->input('email', '')),
            'mobile_number' => $this->filled('mobile_number')
                ? IdentifierNormalizer::normalizeMobile((string) $this->input('mobile_number'))
                : null,
        ]);
    }

    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('mongodb.users', 'email')->ignore($userId, '_id'),
            ],
            'mobile_number' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('mongodb.users', 'mobile_number')->ignore($userId, '_id'),
            ],
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Please check your profile details.',
            'errors' => $validator->errors(),
        ], 422));
    }
}
