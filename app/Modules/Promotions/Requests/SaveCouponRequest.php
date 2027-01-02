<?php

declare(strict_types=1);

namespace App\Modules\Promotions\Requests;

use App\Modules\Promotions\Models\Coupon;
use App\Support\AdminValidationLanguage;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveCouponRequest extends FormRequest
{
    use AdminValidationLanguage;

    public function authorize(): bool
    {
        return $this->user()?->can('manage-catalog') ?? false;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('code'))) {
            $this->merge(['code' => Coupon::normalizeCode($this->input('code'))]);
        }
    }

    /** @return array<string, array<mixed>> */
    public function rules(): array
    {
        $money = 'regex:/\A(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?\z/';

        return [
            'code' => ['required', 'string', 'min:3', 'max:40', 'regex:/\A[A-Z0-9_-]+\z/', Rule::unique('coupons', 'code')->ignore($this->route('coupon'))],
            'type' => ['required', Rule::in(Coupon::TYPES)],
            'value' => ['required', $money, 'numeric', 'gt:0', ...($this->input('type') === 'percent' ? ['max:100'] : [])],
            'max_discount' => ['nullable', $money, 'numeric', 'gt:0'],
            'min_subtotal' => ['nullable', $money],
            'usage_limit' => ['nullable', 'integer', 'min:1', 'max:1000000'],
            'per_customer_limit' => ['nullable', 'integer', 'min:1', 'max:1000'],
            'landing_page_id' => ['nullable', 'integer', Rule::exists('landing_pages', 'id')],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', ...($this->filled('starts_at') ? ['after:starts_at'] : [])],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return array_merge($this->adminValidationMessages(), $this->usesBengaliAdminLanguage()
            ? ['code.regex' => 'কোডে শুধু ইংরেজি অক্ষর, সংখ্যা, - ও _ দিন।', 'value.max' => 'ছাড় ১০০%-এর বেশি হতে পারবে না।', 'ends_at.after' => 'শেষের সময় শুরুর পরে হতে হবে।']
            : ['code.regex' => 'Use only letters, numbers, - and _ in the code.', 'value.max' => 'A discount cannot be more than 100%.', 'ends_at.after' => 'The end must be after the start.']);
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return $this->usesBengaliAdminLanguage() ? [
            'code' => 'কুপন কোড', 'type' => 'ছাড়ের ধরন', 'value' => 'ছাড়ের পরিমাণ', 'max_discount' => 'সর্বোচ্চ ছাড়', 'min_subtotal' => 'সর্বনিম্ন অর্ডার',
            'usage_limit' => 'মোট ব্যবহারের সীমা', 'per_customer_limit' => 'প্রতি ক্রেতার সীমা', 'landing_page_id' => 'ল্যান্ডিং পেজ', 'starts_at' => 'শুরু', 'ends_at' => 'শেষ',
        ] : [];
    }

    /** @return array<string, mixed> */
    public function couponData(): array
    {
        $data = $this->validated();
        foreach (['starts_at', 'ends_at'] as $field) {
            $data[$field] = ! empty($data[$field]) ? CarbonImmutable::parse($data[$field])->utc() : null;
        }
        if ($data['type'] === 'fixed') {
            $data['max_discount'] = null;
        }

        return $data;
    }
}
