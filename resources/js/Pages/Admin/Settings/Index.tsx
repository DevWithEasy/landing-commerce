import { useAdminPageLabels } from '@/Shared/i18n/adminPageLabels';
import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    Eye,
    EyeOff,
    Loader2,
    Lock,
    MessageSquare,
    Save,
    Shield,
    Sparkles,
    Store,
    Trash2,
    Truck,
    Wifi,
} from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import type { SharedProps } from '@/types';

interface SettingsData {
    courier_default: string;
    steadfast_api_key: string;
    steadfast_api_key_configured: boolean;
    steadfast_secret_key: string;
    steadfast_secret_key_configured: boolean;
    steadfast_base_url: string;

    pathao_client_id: string;
    pathao_client_id_configured: boolean;
    pathao_client_secret: string;
    pathao_client_secret_configured: boolean;
    pathao_username: string;
    pathao_username_configured: boolean;
    pathao_password: string;
    pathao_password_configured: boolean;
    pathao_store_id: string;
    pathao_base_url: string;

    redx_api_token: string;
    redx_api_token_configured: boolean;
    redx_base_url: string;

    sms_default: string;
    greenweb_token: string;
    greenweb_token_configured: boolean;
    greenweb_base_url: string;

    ssl_wireless_api_token: string;
    ssl_wireless_api_token_configured: boolean;
    ssl_wireless_sid: string;
    ssl_wireless_sid_configured: boolean;
    ssl_wireless_base_url: string;

    smspoh_token: string;
    smspoh_token_configured: boolean;
    smspoh_sender_id: string;
    smspoh_base_url: string;

    store_name: string;
    store_phone: string;
    store_whatsapp: string;
    store_language?: string;
    store_language_switcher?: string;

    ai_gemini_api_key: string;
    ai_gemini_api_key_configured: boolean;
    ai_enabled: string;

    fraud_phone_validation_enabled: string;
    fraud_phone_validation_mode: string;
    fraud_block_phones_enabled: string;
    fraud_blocked_phones: string;
    fraud_block_emails_enabled: string;
    fraud_blocked_emails: string;
    fraud_block_ips_enabled: string;
    fraud_blocked_ips: string;
    fraud_restrict_multiple_orders: string;
    fraud_multiple_orders_hours: string;
    fraud_multiple_orders_limit: string;
    fraud_error_contact_phone: string;
}

interface SettingsIndexProps extends SharedProps {
    settings: SettingsData;
    courierDrivers: Record<string, string>;
    smsDrivers: Record<string, string>;
    courierConfigured: Record<string, boolean>;
    smsConfigured: Record<string, boolean>;
}

interface ConnectionTestResponse {
    success?: boolean;
    message?: string;
    errors?: Record<string, string[]>;
}

type CourierDriverKey = 'mock' | 'steadfast' | 'pathao' | 'redx';

interface CourierTestResult {
    type: 'success' | 'error';
    message: string;
    local?: boolean;
}

interface FraudToggleRowProps {
    label: string;
    description: string;
    checked: boolean;
    onToggle: () => void;
    children?: ReactNode;
    isFirst?: boolean;
}

function FraudToggleRow({
    label,
    description,
    checked,
    onToggle,
    children,
    isFirst = false,
}: FraudToggleRowProps) {
    return (
        <div className={`py-4 ${isFirst ? 'pt-0' : ''} space-y-3`}>
            <div className="flex items-center justify-between gap-4">
                <div>
                    <p className="text-sm font-semibold text-gray-900">{label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{description}</p>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={label}
                    onClick={onToggle}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 ${
                        checked ? 'bg-emerald-600' : 'bg-gray-200'
                    }`}
                >
                    <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                            checked ? 'translate-x-5' : 'translate-x-0'
                        }`}
                    />
                </button>
            </div>
            {checked && children}
        </div>
    );
}

export default function SettingsIndex({
    settings,
    courierDrivers,
    smsDrivers,
    courierConfigured,
    smsConfigured,
}: SettingsIndexProps) {
    const { t, bn } = useAdminPageLabels();
    const [activeTab, setActiveTab] = useState<'couriers' | 'sms' | 'store' | 'ai' | 'fraud'>('couriers');
    const [revealedFields, setRevealedFields] = useState<Record<string, boolean>>({});
    const [testingConnection, setTestingConnection] = useState(false);
    const [testResult, setTestResult] = useState<{
        type: 'success' | 'error';
        message: string;
        local?: boolean;
        saveReminder?: boolean;
    } | null>(null);
    const [testingCourier, setTestingCourier] = useState<CourierDriverKey | null>(null);
    const [courierTestResults, setCourierTestResults] = useState<
        Partial<Record<CourierDriverKey, CourierTestResult>>
    >({});

    const { data, setData, post, processing, errors } = useForm({
        courier_default: settings.courier_default || 'mock',
        steadfast_api_key: '',
        steadfast_secret_key: '',
        steadfast_base_url: settings.steadfast_base_url || '',

        pathao_client_id: '',
        pathao_client_secret: '',
        pathao_username: '',
        pathao_password: '',
        pathao_store_id: settings.pathao_store_id || '',
        pathao_base_url: settings.pathao_base_url || '',

        redx_api_token: '',
        redx_base_url: settings.redx_base_url || '',

        sms_default: settings.sms_default || 'mock',
        greenweb_token: '',
        greenweb_base_url: settings.greenweb_base_url || '',

        ssl_wireless_api_token: '',
        ssl_wireless_sid: '',
        ssl_wireless_base_url: settings.ssl_wireless_base_url || '',

        smspoh_token: '',
        smspoh_sender_id: settings.smspoh_sender_id || '',
        smspoh_base_url: settings.smspoh_base_url || '',

        store_name: settings.store_name || '',
        store_phone: settings.store_phone || '',
        store_whatsapp: settings.store_whatsapp || '',
        store_language: settings.store_language === 'bn' ? 'bn' : 'en',
        store_language_switcher: settings.store_language_switcher || '0',

        ai_gemini_api_key: '',
        ai_enabled: settings.ai_enabled || '0',

        fraud_phone_validation_enabled: settings.fraud_phone_validation_enabled || '1',
        fraud_phone_validation_mode: settings.fraud_phone_validation_mode || 'bd_mobile',
        fraud_block_phones_enabled: settings.fraud_block_phones_enabled || '1',
        fraud_blocked_phones: settings.fraud_blocked_phones || '',
        fraud_block_emails_enabled: settings.fraud_block_emails_enabled || '0',
        fraud_blocked_emails: settings.fraud_blocked_emails || '',
        fraud_block_ips_enabled: settings.fraud_block_ips_enabled || '0',
        fraud_blocked_ips: settings.fraud_blocked_ips || '',
        fraud_restrict_multiple_orders: settings.fraud_restrict_multiple_orders || '1',
        fraud_multiple_orders_hours: settings.fraud_multiple_orders_hours || '24',
        fraud_multiple_orders_limit: settings.fraud_multiple_orders_limit || '1',
        fraud_error_contact_phone: settings.fraud_error_contact_phone || '',
    });

    const toggleReveal = (field: string) => {
        setRevealedFields((prev) => ({
            ...prev,
            [field]: !prev[field],
        }));
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/settings', {
            preserveScroll: true,
            onSuccess: () => {
                setData((previous) => ({
                    ...previous,
                    steadfast_api_key: '',
                    steadfast_secret_key: '',
                    pathao_client_id: '',
                    pathao_client_secret: '',
                    pathao_username: '',
                    pathao_password: '',
                    redx_api_token: '',
                    greenweb_token: '',
                    ssl_wireless_api_token: '',
                    ssl_wireless_sid: '',
                    smspoh_token: '',
                    ai_gemini_api_key: '',
                }));
                setRevealedFields({});
            },
        });
    };

    const handleTestConnection = async () => {
        setTestingConnection(true);
        setTestResult(null);

        try {
            const csrfToken =
                (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ||
                '';

            const response = await fetch('/admin/ai/test-connection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    api_key: data.ai_gemini_api_key,
                }),
            });

            let result: ConnectionTestResponse = {};
            try {
                result = (await response.json()) as ConnectionTestResponse;
            } catch {
                result = {};
            }

            if (!response.ok || !result.success) {
                const firstValidationError = result.errors
                    ? Object.values(result.errors).flat()[0]
                    : undefined;
                setTestResult({
                    type: 'error',
                    message:
                        firstValidationError ||
                        result.message ||
                        'Could not connect to Gemini. Please try again.',
                    local: !firstValidationError && !result.message,
                });
                return;
            }

            const baseMessage =
                result.message ||
                'Connection successful. A compatible Gemini model was selected automatically.';
            setTestResult({
                type: 'success',
                message: baseMessage,
                local: !result.message,
                saveReminder: data.ai_gemini_api_key.trim() !== '',
            });
        } catch {
            setTestResult({
                type: 'error',
                message: 'Network error while testing the Gemini connection.',
                local: true,
            });
        } finally {
            setTestingConnection(false);
        }
    };

    const clearCourierTestResult = (driver: CourierDriverKey) => {
        setCourierTestResults((previous) => {
            if (!(driver in previous)) {
                return previous;
            }

            const next = { ...previous };
            delete next[driver];

            return next;
        });
    };

    const handleTestCourierConnection = async (driver: CourierDriverKey) => {
        setTestingCourier(driver);
        clearCourierTestResult(driver);

        try {
            const csrfToken =
                (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ||
                '';
            const payload: Record<string, string> = { driver };

            if (driver === 'steadfast') {
                payload.steadfast_api_key = data.steadfast_api_key;
                payload.steadfast_secret_key = data.steadfast_secret_key;
                payload.steadfast_base_url = data.steadfast_base_url;
            } else if (driver === 'pathao') {
                payload.pathao_client_id = data.pathao_client_id;
                payload.pathao_client_secret = data.pathao_client_secret;
                payload.pathao_username = data.pathao_username;
                payload.pathao_password = data.pathao_password;
                payload.pathao_store_id = data.pathao_store_id;
                payload.pathao_base_url = data.pathao_base_url;
            } else if (driver === 'redx') {
                payload.redx_api_token = data.redx_api_token;
                payload.redx_base_url = data.redx_base_url;
            }

            const response = await fetch('/admin/couriers/test-connection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify(payload),
            });

            let result: ConnectionTestResponse = {};
            try {
                result = (await response.json()) as ConnectionTestResponse;
            } catch {
                result = {};
            }

            if (!response.ok || !result.success) {
                const firstValidationError = result.errors
                    ? Object.values(result.errors).flat()[0]
                    : undefined;

                setCourierTestResults((previous) => ({
                    ...previous,
                    [driver]: {
                        type: 'error',
                        message:
                            firstValidationError ||
                            result.message ||
                            'Could not verify this courier connection. Please try again.',
                        local: !firstValidationError && !result.message,
                    },
                }));
                return;
            }

            setCourierTestResults((previous) => ({
                ...previous,
                [driver]: {
                    type: 'success',
                    message: result.message || 'Courier connection verified successfully.',
                    local: !result.message,
                },
            }));
        } catch {
            setCourierTestResults((previous) => ({
                ...previous,
                [driver]: {
                    type: 'error',
                    message: 'Network error while testing the courier connection.',
                    local: true,
                },
            }));
        } finally {
            setTestingCourier(null);
        }
    };

    const renderCourierCheckButton = (driver: 'steadfast' | 'pathao' | 'redx') => (
        <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleTestCourierConnection(driver)}
            disabled={testingCourier !== null}
        >
            {testingCourier === driver ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
                <Wifi className="w-4 h-4 mr-1.5" />
            )}
            {testingCourier === driver ? t('Checking...') : t("Check Connection")}
        </Button>
    );

    const renderCourierTestResult = (driver: CourierDriverKey) => {
        const result = courierTestResults[driver];

        if (!result) {
            return null;
        }

        return (
            <div
                className={`flex items-start space-x-2 rounded-lg border p-3 text-xs ${
                    result.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
            >
                {result.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                ) : (
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                )}
                <span className="leading-relaxed">{result.local ? t(result.message) : result.message}</span>
            </div>
        );
    };

    const handleRemoveKey = () => {
        if (
            !window.confirm(
                bn ? 'সংরক্ষিত Gemini API key সরাবেন? বিদ্যমান পেজ, revision ও তৈরি block অপরিবর্তিত থাকবে।' : 'Remove the saved Gemini API key? Existing pages, revisions, and generated blocks will not be changed.'
            )
        ) {
            return;
        }

        router.delete('/admin/ai/key', {
            preserveScroll: true,
            onSuccess: () => {
                setTestResult(null);
                setData('ai_gemini_api_key', '');
            },
        });
    };

    const aiConfigured = settings.ai_gemini_api_key_configured;
    const aiEnabled = data.ai_enabled === '1';

    return (
        <AdminLayout
            title={t("Settings & Integrations")}
            subtitle={t("Manage encrypted integration credentials, delivery partners, and store details")}
            actions={
                <Button
                    type="submit"
                    form="settings-form"
                    variant="primary"
                    size="sm"
                    disabled={processing}
                    className="bg-primary-600 hover:bg-primary-700 text-white shadow-xs"
                >
                    <Save className="w-4 h-4 mr-1.5" />
                    {processing ? t("Saving Changes...") : t("Save Settings")}
                </Button>
            }
        >
            <Head title={t("Settings & Integrations - Admin")} />

            <div className="max-w-5xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6">
                {/* Security Announcement Banner */}
                <div className="p-4 rounded-xl bg-slate-900 text-white shadow-sm flex items-start space-x-3.5 border border-slate-800">
                    <span className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
                        <Lock className="w-5 h-5" />
                    </span>
                    <div>
                        <h2 className="text-sm font-bold text-white">
                            {t("Zero-Knowledge Encrypted Credential Vault")}
                        </h2>
                        <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                            {t("API tokens and private secret keys are secured with AES-256 database encryption before storage. Masked credentials (••••••••) indicate active encrypted settings and will not be overwritten unless a new value is entered.")}
                        </p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-gray-200 space-x-6 sm:space-x-8 overflow-x-auto">
                    <button
                        type="button"
                        onClick={() => setActiveTab('couriers')}
                        className={`pb-4 px-1 text-sm font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                            activeTab === 'couriers'
                                ? 'border-primary-600 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        <Truck className="w-4 h-4" />
                        <span>{t("Courier Partners")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('sms')}
                        className={`pb-4 px-1 text-sm font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                            activeTab === 'sms'
                                ? 'border-primary-600 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        <MessageSquare className="w-4 h-4" />
                        <span>{t("SMS Gateways")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('store')}
                        className={`pb-4 px-1 text-sm font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                            activeTab === 'store'
                                ? 'border-primary-600 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        <Store className="w-4 h-4" />
                        <span>{t("Store Details")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('ai')}
                        className={`pb-4 px-1 text-sm font-semibold border-b-2 flex items-center space-x-2 shrink-0 transition-colors ${
                            activeTab === 'ai'
                                ? 'border-primary-600 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        <Sparkles className="w-4 h-4" />
                        <span>{t("AI Settings")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('fraud')}
                        className={`pb-4 px-1 text-sm font-semibold border-b-2 flex items-center space-x-2 shrink-0 transition-colors ${
                            activeTab === 'fraud'
                                ? 'border-primary-600 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        <Shield className="w-4 h-4" />
                        <span>{t("Fraud Shield")}</span>
                    </button>
                </div>

                <form id="settings-form" onSubmit={handleSubmit} className="space-y-6">
                    {Object.keys(errors).length > 0 && (
                        <div
                            role="alert"
                            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800"
                        >
                            <div className="flex items-start space-x-2">
                                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
                                <div>
                                    <p className="font-bold text-rose-900">{t("Could not save settings. Please fix the following validation errors:")}</p>
                                    <ul className="mt-1.5 list-disc list-inside space-y-0.5">
                                        {Object.entries(errors).map(([field, message]) => (
                                            <li key={field}>
                                                <span className="font-mono font-semibold">
                                                    {field}
                                                </span>
                                                : {message}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* COURIER TAB */}
                    {activeTab === 'couriers' && (
                        <div className="space-y-6">
                            {/* Default Courier Card */}
                            <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6">
                                <h3 className="text-sm font-bold text-gray-900 mb-1">{t("Default Delivery Partner")}</h3>
                                <p className="text-xs text-gray-500 mb-4">{t("Primary courier service used automatically for 1-click order dispatch.")}</p>
                                <div className="max-w-md">
                                    <label
                                        htmlFor="courier_default"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >{t("Active Courier Driver")}</label>
                                    <select
                                        id="courier_default"
                                        value={data.courier_default}
                                        onChange={(e) => setData('courier_default', e.target.value)}
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    >
                                        {Object.entries(courierDrivers).map(([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}{' '}
                                                {courierConfigured[key]
                                                    ? t("\u2713 (Ready)")
                                                    : t("(Credentials Required)")}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
                                        {t("Use the Check Connection button on each provider card to verify the entered credentials and API endpoint before saving. Masked secrets are tested using the saved encrypted values.")}</p>
                                </div>
                            </div>

                            {/* Steadfast Courier */}
                            <div
                                className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4"
                                onChange={() => clearCourierTestResult('steadfast')}
                            >
                                <div className="flex flex-col gap-3 pb-3 border-b border-gray-100 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900">
                                            Steadfast Courier
                                        </h3>
                                        <p className="text-xs text-gray-500">
                                            {t("Nationwide parcel delivery across all 64 districts in Bangladesh")}</p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 ${
                                                settings.steadfast_api_key_configured &&
                                                settings.steadfast_secret_key_configured
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                            }`}
                                        >
                                            <Shield className="w-3.5 h-3.5" />
                                            <span>
                                                {settings.steadfast_api_key_configured &&
                                                settings.steadfast_secret_key_configured
                                                    ? t("Encrypted & Ready")
                                                    : t("Credentials Missing")}
                                            </span>
                                        </span>
                                        {renderCourierCheckButton('steadfast')}
                                    </div>
                                </div>

                                {renderCourierTestResult('steadfast')}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="steadfast_api_key"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Key
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="steadfast_api_key"
                                                type={
                                                    revealedFields.steadfast_api_key
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                value={data.steadfast_api_key}
                                                onChange={(e) =>
                                                    setData('steadfast_api_key', e.target.value)
                                                }
                                                placeholder={
                                                    settings.steadfast_api_key_configured
                                                        ? '••••••••'
                                                        : 'Enter Steadfast API Key'
                                                }
                                                className="w-full px-3 py-2 pr-9 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => toggleReveal('steadfast_api_key')}
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                                            >
                                                {revealedFields.steadfast_api_key ? (
                                                    <EyeOff className="w-4 h-4" />
                                                ) : (
                                                    <Eye className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="steadfast_secret_key"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("Secret Key")}</label>
                                        <div className="relative">
                                            <input
                                                id="steadfast_secret_key"
                                                type={
                                                    revealedFields.steadfast_secret_key
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                value={data.steadfast_secret_key}
                                                onChange={(e) =>
                                                    setData('steadfast_secret_key', e.target.value)
                                                }
                                                placeholder={
                                                    settings.steadfast_secret_key_configured
                                                        ? '••••••••'
                                                        : 'Enter Steadfast Secret Key'
                                                }
                                                className="w-full px-3 py-2 pr-9 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => toggleReveal('steadfast_secret_key')}
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                                            >
                                                {revealedFields.steadfast_secret_key ? (
                                                    <EyeOff className="w-4 h-4" />
                                                ) : (
                                                    <Eye className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label
                                            htmlFor="steadfast_base_url"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Base Endpoint
                                        </label>
                                        <input
                                            id="steadfast_base_url"
                                            type="url"
                                            value={data.steadfast_base_url}
                                            onChange={(e) =>
                                                setData('steadfast_base_url', e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Pathao Courier */}
                            <div
                                className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4"
                                onChange={() => clearCourierTestResult('pathao')}
                            >
                                <div className="flex flex-col gap-3 pb-3 border-b border-gray-100 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900">
                                            Pathao Courier
                                        </h3>
                                        <p className="text-xs text-gray-500">
                                            {t("On-demand and next-day courier fulfillment via Pathao Aladdin API")}</p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 ${
                                                courierConfigured.pathao
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                            }`}
                                        >
                                            <Shield className="w-3.5 h-3.5" />
                                            <span>
                                                {courierConfigured.pathao
                                                    ? t("Encrypted & Ready")
                                                    : t("Credentials Missing")}
                                            </span>
                                        </span>
                                        {renderCourierCheckButton('pathao')}
                                    </div>
                                </div>

                                {renderCourierTestResult('pathao')}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="pathao_client_id"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("Client ID")}</label>
                                        <input
                                            id="pathao_client_id"
                                            type={
                                                revealedFields.pathao_client_id
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            value={data.pathao_client_id}
                                            onChange={(e) =>
                                                setData('pathao_client_id', e.target.value)
                                            }
                                            placeholder={
                                                settings.pathao_client_id_configured
                                                    ? '••••••••'
                                                    : 'Pathao OAuth Client ID'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="pathao_client_secret"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("Client Secret")}</label>
                                        <input
                                            id="pathao_client_secret"
                                            type={
                                                revealedFields.pathao_client_secret
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            value={data.pathao_client_secret}
                                            onChange={(e) =>
                                                setData('pathao_client_secret', e.target.value)
                                            }
                                            placeholder={
                                                settings.pathao_client_secret_configured
                                                    ? '••••••••'
                                                    : 'Pathao OAuth Client Secret'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="pathao_username"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("Username / Email")}</label>
                                        <input
                                            id="pathao_username"
                                            type={
                                                revealedFields.pathao_username ? 'text' : 'password'
                                            }
                                            value={data.pathao_username}
                                            onChange={(e) =>
                                                setData('pathao_username', e.target.value)
                                            }
                                            placeholder={
                                                settings.pathao_username_configured
                                                    ? '••••••••'
                                                    : 'Merchant Account Email'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="pathao_password"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("Password")}</label>
                                        <input
                                            id="pathao_password"
                                            type={
                                                revealedFields.pathao_password ? 'text' : 'password'
                                            }
                                            value={data.pathao_password}
                                            onChange={(e) =>
                                                setData('pathao_password', e.target.value)
                                            }
                                            placeholder={
                                                settings.pathao_password_configured
                                                    ? '••••••••'
                                                    : 'Account Password'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="pathao_store_id"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("Store ID")}</label>
                                        <input
                                            id="pathao_store_id"
                                            type="text"
                                            value={data.pathao_store_id}
                                            onChange={(e) =>
                                                setData('pathao_store_id', e.target.value)
                                            }
                                            placeholder="e.g. 123456"
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                        <p className="text-[11px] text-gray-400 mt-1">{t("Required for Pathao parcel booking. Copy it from your Pathao Merchant Dashboard.")}</p>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label
                                            htmlFor="pathao_base_url"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            Pathao Base URL
                                        </label>
                                        <input
                                            id="pathao_base_url"
                                            type="url"
                                            value={data.pathao_base_url}
                                            onChange={(e) =>
                                                setData('pathao_base_url', e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* RedX Courier */}
                            <div
                                className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4"
                                onChange={() => clearCourierTestResult('redx')}
                            >
                                <div className="flex flex-col gap-3 pb-3 border-b border-gray-100 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900">
                                            RedX Courier
                                        </h3>
                                        <p className="text-xs text-gray-500">
                                            {t("RedX doorstep parcel pickup and cash-on-delivery service")}</p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 ${
                                                settings.redx_api_token_configured
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                            }`}
                                        >
                                            <Shield className="w-3.5 h-3.5" />
                                            <span>
                                                {settings.redx_api_token_configured
                                                    ? t("Encrypted & Ready")
                                                    : t("Credentials Missing")}
                                            </span>
                                        </span>
                                        {renderCourierCheckButton('redx')}
                                    </div>
                                </div>

                                {renderCourierTestResult('redx')}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="redx_api_token"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Access Token
                                        </label>
                                        <input
                                            id="redx_api_token"
                                            type={
                                                revealedFields.redx_api_token ? 'text' : 'password'
                                            }
                                            value={data.redx_api_token}
                                            onChange={(e) =>
                                                setData('redx_api_token', e.target.value)
                                            }
                                            placeholder={
                                                settings.redx_api_token_configured
                                                    ? '••••••••'
                                                    : 'RedX API Access Token'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="redx_base_url"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Base URL
                                        </label>
                                        <input
                                            id="redx_base_url"
                                            type="url"
                                            value={data.redx_base_url}
                                            onChange={(e) =>
                                                setData('redx_base_url', e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* SMS GATEWAYS TAB */}
                    {activeTab === 'sms' && (
                        <div className="space-y-6">
                            {/* Default SMS Gateway */}
                            <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6">
                                <h3 className="text-sm font-bold text-gray-900 mb-1">{t("Default SMS Gateway")}</h3>
                                <p className="text-xs text-gray-500 mb-4">{t("Primary provider for automated customer order confirmations and alerts.")}</p>
                                <div className="max-w-md">
                                    <label
                                        htmlFor="sms_default"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >{t("Active SMS Provider")}</label>
                                    <select
                                        id="sms_default"
                                        value={data.sms_default}
                                        onChange={(e) => setData('sms_default', e.target.value)}
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    >
                                        {Object.entries(smsDrivers).map(([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}{' '}
                                                {smsConfigured[key]
                                                    ? t("\u2713 (Ready)")
                                                    : t("(Credentials Required)")}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Greenweb SMS */}
                            <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900">
                                            Greenweb SMS
                                        </h3>
                                        <p className="text-xs text-gray-500">
                                            {t("Low-latency Bangladeshi SMS gateway with masking and non-masking routes")}</p>
                                    </div>
                                    <span
                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 ${
                                            settings.greenweb_token_configured
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                                        }`}
                                    >
                                        <Shield className="w-3.5 h-3.5" />
                                        <span>
                                            {settings.greenweb_token_configured
                                                ? t("Encrypted & Ready")
                                                : t("Credentials Missing")}
                                        </span>
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="greenweb_token"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Token
                                        </label>
                                        <input
                                            id="greenweb_token"
                                            type={
                                                revealedFields.greenweb_token ? 'text' : 'password'
                                            }
                                            value={data.greenweb_token}
                                            onChange={(e) =>
                                                setData('greenweb_token', e.target.value)
                                            }
                                            placeholder={
                                                settings.greenweb_token_configured
                                                    ? '••••••••'
                                                    : 'Greenweb Token'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="greenweb_base_url"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API URL
                                        </label>
                                        <input
                                            id="greenweb_base_url"
                                            type="url"
                                            value={data.greenweb_base_url}
                                            onChange={(e) =>
                                                setData('greenweb_base_url', e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* SSL Wireless SMS */}
                            <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900">
                                            SSL Wireless SMS
                                        </h3>
                                        <p className="text-xs text-gray-500">
                                            {t("Enterprise telecom-grade Push SMS API v3")}</p>
                                    </div>
                                    <span
                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 ${
                                            settings.ssl_wireless_api_token_configured &&
                                            settings.ssl_wireless_sid_configured
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                                        }`}
                                    >
                                        <Shield className="w-3.5 h-3.5" />
                                        <span>
                                            {settings.ssl_wireless_api_token_configured &&
                                            settings.ssl_wireless_sid_configured
                                                ? t("Encrypted & Ready")
                                                : t("Credentials Missing")}
                                        </span>
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="ssl_wireless_api_token"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Token
                                        </label>
                                        <input
                                            id="ssl_wireless_api_token"
                                            type={
                                                revealedFields.ssl_wireless_api_token
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            value={data.ssl_wireless_api_token}
                                            onChange={(e) =>
                                                setData('ssl_wireless_api_token', e.target.value)
                                            }
                                            placeholder={
                                                settings.ssl_wireless_api_token_configured
                                                    ? '••••••••'
                                                    : 'SSL Wireless API Token'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="ssl_wireless_sid"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            SID (Sender Identifier)
                                        </label>
                                        <input
                                            id="ssl_wireless_sid"
                                            type={
                                                revealedFields.ssl_wireless_sid
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            value={data.ssl_wireless_sid}
                                            onChange={(e) =>
                                                setData('ssl_wireless_sid', e.target.value)
                                            }
                                            placeholder={
                                                settings.ssl_wireless_sid_configured
                                                    ? '••••••••'
                                                    : 'SSL Wireless SID'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label
                                            htmlFor="ssl_wireless_base_url"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Endpoint URL
                                        </label>
                                        <input
                                            id="ssl_wireless_base_url"
                                            type="url"
                                            value={data.ssl_wireless_base_url}
                                            onChange={(e) =>
                                                setData('ssl_wireless_base_url', e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* SMSPoh */}
                            <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900">SMSPoh</h3>
                                        <p className="text-xs text-gray-500">
                                            {t("Regional SMS delivery gateway")}</p>
                                    </div>
                                    <span
                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 ${
                                            settings.smspoh_token_configured
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                                        }`}
                                    >
                                        <Shield className="w-3.5 h-3.5" />
                                        <span>
                                            {settings.smspoh_token_configured
                                                ? t("Encrypted & Ready")
                                                : t("Credentials Missing")}
                                        </span>
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label
                                            htmlFor="smspoh_token"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            Bearer Token
                                        </label>
                                        <input
                                            id="smspoh_token"
                                            type={revealedFields.smspoh_token ? 'text' : 'password'}
                                            value={data.smspoh_token}
                                            onChange={(e) =>
                                                setData('smspoh_token', e.target.value)
                                            }
                                            placeholder={
                                                settings.smspoh_token_configured
                                                    ? '••••••••'
                                                    : 'SMSPoh Authorization Token'
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="smspoh_sender_id"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            Sender ID
                                        </label>
                                        <input
                                            id="smspoh_sender_id"
                                            type="text"
                                            value={data.smspoh_sender_id}
                                            onChange={(e) =>
                                                setData('smspoh_sender_id', e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label
                                            htmlFor="smspoh_base_url"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            API Endpoint URL
                                        </label>
                                        <input
                                            id="smspoh_base_url"
                                            type="url"
                                            value={data.smspoh_base_url}
                                            onChange={(e) =>
                                                setData('smspoh_base_url', e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* AI SETTINGS TAB */}
                    {activeTab === 'ai' && (
                        <div className="space-y-6">
                            <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-5">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
                                            <Sparkles className="w-4 h-4 text-violet-600" />
                                            <span>{t("AI Design Generator")}</span>
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-0.5">{t("Each installation uses its own Google AI Studio key. The key is encrypted at rest and never returned to the browser.")}</p>
                                    </div>
                                    <span
                                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                            aiConfigured && aiEnabled
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-amber-50 text-amber-700 border-amber-200'
                                        }`}
                                    >
                                        <Shield className="w-3.5 h-3.5 mr-1" />
                                        {aiConfigured && aiEnabled
                                            ? (bn ? 'AI প্রস্তুত' : 'AI Ready')
                                            : aiConfigured
                                              ? (bn ? 'সেট করা আছে · বন্ধ' : 'Configured · Disabled')
                                              : t("Key Required")}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="sm:col-span-2">
                                        <label
                                            htmlFor="ai_gemini_api_key"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            Google AI Studio API Key
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="ai_gemini_api_key"
                                                type={
                                                    revealedFields.ai_gemini_api_key
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                value={data.ai_gemini_api_key}
                                                onChange={(e) => {
                                                    setData('ai_gemini_api_key', e.target.value);
                                                    setTestResult(null);
                                                }}
                                                placeholder={
                                                    aiConfigured
                                                        ? (bn ? '•••••••• (সংরক্ষিত — বদলাতে নতুন key দিন)' : '•••••••• (Saved — paste a new key to replace)')
                                                        : (bn ? 'AIza... (আপনার Gemini API key)' : 'AIza... (your own Gemini API key)')
                                                }
                                                autoComplete="new-password"
                                                className="w-full px-3 py-2 pr-9 text-xs border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => toggleReveal('ai_gemini_api_key')}
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                                                title={
                                                    revealedFields.ai_gemini_api_key
                                                        ? t("Hide API key")
                                                        : t("Reveal API key")
                                                }
                                            >
                                                {revealedFields.ai_gemini_api_key ? (
                                                    <EyeOff className="w-4 h-4" />
                                                ) : (
                                                    <Eye className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                        <p className="text-[11px] text-gray-400 mt-1">
                                            {t("Create or manage a key at")}{' '}
                                            <a
                                                href="https://aistudio.google.com/apikey"
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-primary-600 hover:underline"
                                            >
                                                Google AI Studio
                                            </a>
                                            {t(". Saving an empty or masked value keeps the existing encrypted key.")}</p>
                                    </div>

                                    <div className="rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-xs text-violet-800">
                                        <span className="font-semibold">{t("Automatic model selection")}</span>
                                        <p className="mt-1">{t("The app selects from Gemini models available to your API key. If a model is unavailable or its quota is exhausted, another compatible model may be tried.")}</p>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="ai_enabled"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("AI Generation Status")}</label>
                                        <select
                                            id="ai_enabled"
                                            value={data.ai_enabled}
                                            onChange={(e) => {
                                                setData('ai_enabled', e.target.value);
                                                setTestResult(null);
                                            }}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            <option value="1">{t("Enabled")}</option>
                                            <option value="0">{t("Disabled")}</option>
                                        </select>
                                    </div>
                                </div>

                                {testResult && (
                                    <div
                                        className={`flex items-start space-x-2 rounded-lg border p-3 text-xs ${
                                            testResult.type === 'success'
                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                : 'bg-rose-50 text-rose-800 border-rose-200'
                                        }`}
                                    >
                                        {testResult.type === 'success' ? (
                                            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                                        ) : (
                                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                        )}
                                        <span className="leading-relaxed">{testResult.local ? t(testResult.message) : testResult.message}{testResult.saveReminder && (bn ? ' Key সংরক্ষণ করতে নিচের Save Settings & Credentials চাপুন।' : ' Click "Save Settings & Credentials" below to save this key to the database.')}</span>
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => void handleTestConnection()}
                                        disabled={testingConnection}
                                    >
                                        {testingConnection ? (
                                            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                                        ) : (
                                            <Wifi className="w-4 h-4 mr-1.5" />
                                        )}
                                        {testingConnection
                                            ? t("Testing Connection...")
                                            : t("Test Connection")}
                                    </Button>

                                    {aiConfigured && (
                                        <Button
                                            type="button"
                                            variant="danger"
                                            size="sm"
                                            onClick={handleRemoveKey}
                                        >
                                            <Trash2 className="w-4 h-4 mr-1.5" />{t("Remove Saved Key")}</Button>
                                    )}

                                    <span className="text-[11px] text-gray-400">{t("Test uses the entered key when provided; otherwise it uses the saved encrypted key.")}</span>
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 leading-relaxed">
                                <div className="flex items-start space-x-2">
                                    <Lock className="w-4 h-4 mt-0.5 text-slate-500 shrink-0" />
                                    <p>
                                        {t("AI can generate either a custom HTML design or editable builder blocks. Generated content is validated before it reaches the Builder and is inserted only after you click")}{' '}
                                        <strong>Add to Canvas</strong>{t(". Disabling AI or removing the key never deletes pages, revisions, or existing blocks.")}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* FRAUD SHIELD TAB */}
                    {activeTab === 'fraud' && (
                        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-6">
                            <div className="flex items-start space-x-3 border-b border-gray-100 pb-4">
                                <span className="p-2 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
                                    <Shield className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900">
                                        {t("Protection Rules & Filters")}
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {t("Set rules to automatically block potentially fraudulent or spam COD orders.")}
                                    </p>
                                </div>
                            </div>

                            <div className="divide-y divide-gray-100">
                                {/* 1. Customer Phone Number Validation */}
                                <FraudToggleRow
                                    isFirst
                                    label={t("Customer Phone Number Validation")}
                                    description={t("Validate customer phone format before allowing order submission.")}
                                    checked={data.fraud_phone_validation_enabled === '1'}
                                    onToggle={() =>
                                        setData(
                                            'fraud_phone_validation_enabled',
                                            data.fraud_phone_validation_enabled === '1' ? '0' : '1'
                                        )
                                    }
                                >
                                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                                        <label
                                            htmlFor="fraud_phone_validation_mode"
                                            className="block text-xs font-semibold text-gray-700"
                                        >
                                            {t("Validation Standard / Target Market")}
                                        </label>
                                        <select
                                            id="fraud_phone_validation_mode"
                                            value={data.fraud_phone_validation_mode}
                                            onChange={(e) =>
                                                setData('fraud_phone_validation_mode', e.target.value)
                                            }
                                            className="w-full max-w-md px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            <option value="bd_mobile">
                                                {t("Bangladesh Mobile Only (Exact 11 Digits, 013-019)")}
                                            </option>
                                            <option value="international">
                                                {t("International Standard (7-15 Digits, +Country Code)")}
                                            </option>
                                        </select>
                                        <p className="text-[11px] text-gray-500 leading-relaxed">
                                            {t("Select \"International Standard\" if you sell globally so foreign customers with country codes (e.g. +1, +44, +971) can place orders without false rejection.")}
                                        </p>
                                    </div>
                                </FraudToggleRow>

                                {/* 2. Block Phone Numbers */}
                                <FraudToggleRow
                                    label={t("Block Phone Numbers")}
                                    description={t("Block orders from blacklisted phone numbers. Synced with 1-click order blocking.")}
                                    checked={data.fraud_block_phones_enabled === '1'}
                                    onToggle={() =>
                                        setData(
                                            'fraud_block_phones_enabled',
                                            data.fraud_block_phones_enabled === '1' ? '0' : '1'
                                        )
                                    }
                                >
                                    <textarea
                                        id="fraud_blocked_phones"
                                        rows={3}
                                        value={data.fraud_blocked_phones}
                                        onChange={(e) => setData('fraud_blocked_phones', e.target.value)}
                                        placeholder="01710000000, 01810000000 (one per line or comma-separated)"
                                        className="w-full px-3 py-2 text-xs font-mono border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </FraudToggleRow>

                                {/* 3. Block Email Addresses */}
                                <FraudToggleRow
                                    label={t("Block Email Addresses")}
                                    description={t("Block orders from blacklisted customer or custom checkout emails.")}
                                    checked={data.fraud_block_emails_enabled === '1'}
                                    onToggle={() =>
                                        setData(
                                            'fraud_block_emails_enabled',
                                            data.fraud_block_emails_enabled === '1' ? '0' : '1'
                                        )
                                    }
                                >
                                    <textarea
                                        id="fraud_blocked_emails"
                                        rows={3}
                                        value={data.fraud_blocked_emails}
                                        onChange={(e) => setData('fraud_blocked_emails', e.target.value)}
                                        placeholder="spammer@example.com, scam@mail.com (one per line or comma-separated)"
                                        className="w-full px-3 py-2 text-xs font-mono border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </FraudToggleRow>

                                {/* 4. Block IP Addresses */}
                                <FraudToggleRow
                                    label={t("Block IP Addresses")}
                                    description={t("Block orders from blocked IP addresses (supports wildcard like 103.205.1.*).")}
                                    checked={data.fraud_block_ips_enabled === '1'}
                                    onToggle={() =>
                                        setData(
                                            'fraud_block_ips_enabled',
                                            data.fraud_block_ips_enabled === '1' ? '0' : '1'
                                        )
                                    }
                                >
                                    <textarea
                                        id="fraud_blocked_ips"
                                        rows={3}
                                        value={data.fraud_blocked_ips}
                                        onChange={(e) => setData('fraud_blocked_ips', e.target.value)}
                                        placeholder="192.168.1.100, 103.205.1.* (one per line or comma-separated)"
                                        className="w-full px-3 py-2 text-xs font-mono border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </FraudToggleRow>

                                {/* 5. Restrict multiple orders from same Phone & IP */}
                                <FraudToggleRow
                                    label={t("Restrict multiple orders from same Phone & IP")}
                                    description={t("Limit repeat orders from the same phone number or IP within a time window.")}
                                    checked={data.fraud_restrict_multiple_orders === '1'}
                                    onToggle={() =>
                                        setData(
                                            'fraud_restrict_multiple_orders',
                                            data.fraud_restrict_multiple_orders === '1' ? '0' : '1'
                                        )
                                    }
                                >
                                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label
                                                htmlFor="fraud_multiple_orders_hours"
                                                className="block text-xs font-semibold text-gray-700"
                                            >
                                                {t("Restrict multiple orders Time (Hours)")}
                                            </label>
                                            <p className="text-[11px] text-gray-500 mt-0.5 mb-2">
                                                {t("Time window in hours (Min: 1, Max: 168).")}
                                            </p>
                                            <input
                                                id="fraud_multiple_orders_hours"
                                                type="number"
                                                min={1}
                                                max={168}
                                                value={data.fraud_multiple_orders_hours}
                                                onChange={(e) =>
                                                    setData('fraud_multiple_orders_hours', e.target.value)
                                                }
                                                className="w-36 px-3 py-2 text-sm font-mono border border-gray-300 rounded-lg bg-white focus:ring-primary-500 focus:border-primary-500"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="fraud_multiple_orders_limit"
                                                className="block text-xs font-semibold text-gray-700"
                                            >
                                                {t("Restrict multiple orders limit")}
                                            </label>
                                            <p className="text-[11px] text-gray-500 mt-0.5 mb-2">
                                                {t("Maximum orders allowed in this time window (Min: 1, Max: 100).")}
                                            </p>
                                            <input
                                                id="fraud_multiple_orders_limit"
                                                type="number"
                                                min={1}
                                                max={100}
                                                value={data.fraud_multiple_orders_limit}
                                                onChange={(e) =>
                                                    setData('fraud_multiple_orders_limit', e.target.value)
                                                }
                                                className="w-36 px-3 py-2 text-sm font-mono border border-gray-300 rounded-lg bg-white focus:ring-primary-500 focus:border-primary-500"
                                            />
                                        </div>
                                    </div>
                                </FraudToggleRow>

                                {/* 6. Checkout Process Error Contact Phone Number */}
                                <div className="pt-4 space-y-2">
                                    <label
                                        htmlFor="fraud_error_contact_phone"
                                        className="block text-sm font-semibold text-gray-900"
                                    >
                                        {t("Checkout Process Error Contact Phone Number")}
                                    </label>
                                    <p className="text-xs text-gray-500">
                                        {t("Phone number displayed in checkout error messages so genuine buyers can reach you.")}
                                    </p>
                                    <input
                                        id="fraud_error_contact_phone"
                                        type="text"
                                        value={data.fraud_error_contact_phone}
                                        onChange={(e) =>
                                            setData('fraud_error_contact_phone', e.target.value)
                                        }
                                        placeholder="+8801700000000 or 01700000000"
                                        className="w-full max-w-sm px-3 py-2 text-sm font-mono border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STORE TAB */}
                    {activeTab === 'store' && (
                        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4">
                            <h3 className="text-sm font-bold text-gray-900 mb-1">{t("Store Information & Support")}</h3>
                            <p className="text-xs text-gray-500 mb-4">{t("Public store metadata displayed on checkout headers, thermal receipts, and WhatsApp inquiry buttons.")}</p>

                            <div className="space-y-4 max-w-lg">
                                <div>
                                    <label
                                        htmlFor="store_name"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >{t("Store Brand Name")}</label>
                                    <input
                                        id="store_name"
                                        type="text"
                                        value={data.store_name}
                                        onChange={(e) => setData('store_name', e.target.value)}
                                        placeholder={t("e.g. Dhaka Heritage")}
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="store_phone"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >{t("Customer Care Helpline")}</label>
                                    <input
                                        id="store_phone"
                                        type="text"
                                        value={data.store_phone}
                                        onChange={(e) => setData('store_phone', e.target.value)}
                                        placeholder="e.g. 01700000000"
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="store_whatsapp"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >{t("Merchant WhatsApp Number (for Order Confirmation)")}</label>
                                    <input
                                        id="store_whatsapp"
                                        type="text"
                                        value={data.store_whatsapp}
                                        onChange={(e) => setData('store_whatsapp', e.target.value)}
                                        placeholder="e.g. +8801700000000"
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg font-mono focus:ring-primary-500 focus:border-primary-500"
                                    />
                                    <p className="text-[11px] text-gray-400 mt-1">{t("Used for the direct WhatsApp help button on the order confirmation thank-you page.")}</p>
                                </div>

                                <div className="pt-3 border-t border-gray-100 space-y-4">
                                    <div>
                                        <label
                                            htmlFor="store_language"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >{t("Storefront Default Language")}</label>
                                        <select
                                            id="store_language"
                                            value={data.store_language}
                                            onChange={(e) => setData('store_language', e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            <option value="en">{t("English (Default)")}</option>
                                            <option value="bn">{t("Bangla (বাংলা)")}</option>
                                        </select>
                                        <p className="text-[11px] text-gray-400 mt-1">{t("Controls fixed customer-facing UI labels (Cart, Search, Checkout, Buttons, Account) across your storefront.")}</p>
                                    </div>

                                    <div className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 p-3.5 bg-gray-50/70">
                                        <div>
                                            <p className="text-xs font-semibold text-gray-900">{t("Allow Customer Language Switcher in Header")}</p>
                                            <p className="text-[11px] text-gray-500 mt-0.5">{t("When enabled, visitors can switch between English and Bangla directly from the storefront header.")}</p>
                                        </div>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={data.store_language_switcher === '1'}
                                            aria-label={t("Allow Customer Language Switcher in Header")}
                                            onClick={() => setData('store_language_switcher', data.store_language_switcher === '1' ? '0' : '1')}
                                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                                                data.store_language_switcher === '1' ? 'bg-primary-600' : 'bg-gray-200'
                                            }`}
                                        >
                                            <span
                                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                                                    data.store_language_switcher === '1' ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end pt-4">
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            disabled={processing}
                            className="bg-primary-600 hover:bg-primary-700 text-white shadow-xs"
                        >
                            <Save className="w-4 h-4 mr-2" />
                            {processing ? t("Saving Changes...") : t("Save Settings & Credentials")}
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
