<?php

namespace App\Http\Requests\Api\V1;

use App\Support\IdentifierNormalizer;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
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
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('mongodb.users', 'email'),
            ],
            'mobile_number' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('mongodb.users', 'mobile_number'),
            ],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Please check your registration details.',
            'errors' => $validator->errors(),
        ], 422));
    }
}
