import { useState, useEffect } from 'react';
import { Building2, Mail, Phone, Globe, MapPin, Palette, DollarSign, FileText, Share2, Save, Upload, AlertCircle, Key, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useDialog } from '../lib/useDialog';

interface BusinessSettings {
  id?: string;
  business_name: string;
  business_legal_name: string;
  business_type: string;
  tax_id: string;
  email: string;
  phone: string;
  website: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  logo_url: string;
  admin_contact_email: string;
  primary_color: string;
  secondary_color: string;
  currency: string;
  weight_unit: string;
  dimension_unit: string;
  timezone: string;
  date_format: string;
  invoice_prefix: string;
  order_prefix: string;
  invoice_notes: string;
  terms_and_conditions: string;
  social_media: {
    facebook?: string;
    instagram?: string;
    pinterest?: string;
    linkedin?: string;
    twitter?: string;
  };
  ebay_api_key: string;
  ebay_affiliate_id: string;
  openai_api_key: string;
  metals_api_key: string;
  ijewel_api_key: string;
  ijewel_workspace_id: string;
  stripe_api_key: string;
  stripe_publishable_key: string;
  resend_api_key: string;
  custom_api_endpoints: Record<string, string>;
}

const BUSINESS_TYPES = [
  'Retailer',
  'Manufacturer',
  'Designer',
  'Workshop',
  'Wholesaler',
  'Custom Jeweler',
  'Repair Shop',
];

const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR', 'JPY', 'CNY'];
const WEIGHT_UNITS = ['grams', 'oz', 'dwt', 'kg'];
const DIMENSION_UNITS = ['mm', 'cm', 'inches'];

function BusinessSettings() {
  const { showToast } = useDialog();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [showApiKeys, setShowApiKeys] = useState<Record<string, boolean>>({});
  const [settings, setSettings] = useState<BusinessSettings>({
    business_name: '',
    business_legal_name: '',
    business_type: 'Retailer',
    tax_id: '',
    email: '',
    phone: '',
    website: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'United States',
    logo_url: '',
    admin_contact_email: 'admin@bycaliskan.com',
    primary_color: '#3B82F6',
    secondary_color: '#10B981',
    currency: 'USD',
    weight_unit: 'grams',
    dimension_unit: 'mm',
    timezone: 'America/New_York',
    date_format: 'MM/DD/YYYY',
    invoice_prefix: 'INV-',
    order_prefix: 'ORD-',
    invoice_notes: '',
    terms_and_conditions: '',
    social_media: {},
    ebay_api_key: '',
    ebay_affiliate_id: '',
    openai_api_key: '',
    metals_api_key: '',
    ijewel_api_key: '',
    ijewel_workspace_id: '',
    stripe_api_key: '',
    resend_api_key: '',
    stripe_publishable_key: '',
    custom_api_endpoints: {},
  });

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const { data, error } = await supabase
        .from('business_settings')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setSettings({
          ...data,
          social_media: data.social_media || {},
        });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      showToast({ message: 'Error loading settings', type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast({ message: 'Please upload an image file', type: 'error' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast({ message: 'Image must be less than 5MB', type: 'error' });
      return;
    }

    setUploadingLogo(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `company-logo.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('company-logo')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('company-logo')
        .getPublicUrl(fileName);

      setSettings({ ...settings, logo_url: publicUrl });
      showToast({ message: 'Logo uploaded successfully. Save changes to apply.', type: 'success' });
    } catch (error) {
      console.error('Error uploading logo:', error);
      showToast({ message: 'Error uploading logo', type: 'error' });
    } finally {
      setUploadingLogo(false);
      event.target.value = '';
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const settingsData = {
        ...settings,
        updated_at: new Date().toISOString(),
      };

      if (settings.id) {
        const { error } = await supabase
          .from('business_settings')
          .update(settingsData)
          .eq('id', settings.id);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('business_settings')
          .insert([settingsData])
          .select()
          .single();

        if (error) throw error;
        if (data) setSettings({ ...settings, id: data.id });
      }

      showToast({ message: 'Settings saved successfully', type: 'success' });

      // Trigger event to update logo across the app
      window.dispatchEvent(new CustomEvent('logo-updated', { detail: { logoUrl: settings.logo_url } }));
    } catch (error) {
      console.error('Error saving settings:', error);
      showToast({ message: 'Error saving settings', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-600">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Business Settings</h1>
          <p className="text-slate-600 mt-1">Manage your business information, branding, and preferences</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Building2 className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">Business Information</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Business Name *</label>
            <input
              type="text"
              value={settings.business_name}
              onChange={(e) => setSettings({ ...settings, business_name: e.target.value })}
              placeholder="Your Business Name"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Legal Name</label>
            <input
              type="text"
              value={settings.business_legal_name}
              onChange={(e) => setSettings({ ...settings, business_legal_name: e.target.value })}
              placeholder="Legal Business Name"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Business Type</label>
            <select
              value={settings.business_type}
              onChange={(e) => setSettings({ ...settings, business_type: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Tax ID / EIN</label>
            <input
              type="text"
              value={settings.tax_id}
              onChange={(e) => setSettings({ ...settings, tax_id: e.target.value })}
              placeholder="XX-XXXXXXX"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Mail className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">Contact Information</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              placeholder="contact@yourbusiness.com"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Admin Contact Email</label>
            <input
              type="email"
              value={settings.admin_contact_email}
              onChange={(e) => setSettings({ ...settings, admin_contact_email: e.target.value })}
              placeholder="admin@bycaliskan.com"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <p className="mt-1 text-xs text-slate-500">Shown on login page for access requests</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Phone</label>
            <input
              type="tel"
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              placeholder="+1 (555) 123-4567"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Website</label>
            <input
              type="url"
              value={settings.website}
              onChange={(e) => setSettings({ ...settings, website: e.target.value })}
              placeholder="https://yourbusiness.com"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <MapPin className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">Business Address</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">Address Line 1</label>
            <input
              type="text"
              value={settings.address_line1}
              onChange={(e) => setSettings({ ...settings, address_line1: e.target.value })}
              placeholder="Street address"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">Address Line 2</label>
            <input
              type="text"
              value={settings.address_line2}
              onChange={(e) => setSettings({ ...settings, address_line2: e.target.value })}
              placeholder="Suite, unit, building, floor, etc."
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">City</label>
            <input
              type="text"
              value={settings.city}
              onChange={(e) => setSettings({ ...settings, city: e.target.value })}
              placeholder="City"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">State / Province</label>
            <input
              type="text"
              value={settings.state}
              onChange={(e) => setSettings({ ...settings, state: e.target.value })}
              placeholder="State"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Postal Code</label>
            <input
              type="text"
              value={settings.postal_code}
              onChange={(e) => setSettings({ ...settings, postal_code: e.target.value })}
              placeholder="ZIP / Postal Code"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Country</label>
            <input
              type="text"
              value={settings.country}
              onChange={(e) => setSettings({ ...settings, country: e.target.value })}
              placeholder="Country"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Palette className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">Branding</h2>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Business Logo</label>
            <div className="flex items-start gap-4">
              {settings.logo_url && (
                <div className="flex-shrink-0">
                  <img
                    src={settings.logo_url}
                    alt="Business Logo"
                    className="w-32 h-32 object-contain border-2 border-slate-200 rounded-lg bg-slate-50"
                  />
                </div>
              )}
              <div className="flex-1">
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                    disabled={uploadingLogo}
                  />
                  <div className="flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors">
                    <Upload className="w-5 h-5 text-slate-600" />
                    <span className="text-sm text-slate-600">
                      {uploadingLogo ? 'Uploading...' : 'Upload Logo (PNG, JPG, max 5MB)'}
                    </span>
                  </div>
                </label>
                <p className="text-xs text-slate-500 mt-2">
                  Recommended size: 500x500 pixels or larger for best quality
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Primary Brand Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={settings.primary_color}
                  onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })}
                  className="w-16 h-12 rounded-lg border border-slate-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.primary_color}
                  onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })}
                  placeholder="#3B82F6"
                  className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Secondary Brand Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={settings.secondary_color}
                  onChange={(e) => setSettings({ ...settings, secondary_color: e.target.value })}
                  className="w-16 h-12 rounded-lg border border-slate-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.secondary_color}
                  onChange={(e) => setSettings({ ...settings, secondary_color: e.target.value })}
                  placeholder="#10B981"
                  className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <DollarSign className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">Regional Settings</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Currency</label>
            <select
              value={settings.currency}
              onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {CURRENCIES.map((curr) => (
                <option key={curr} value={curr}>{curr}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Weight Unit</label>
            <select
              value={settings.weight_unit}
              onChange={(e) => setSettings({ ...settings, weight_unit: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {WEIGHT_UNITS.map((unit) => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Dimension Unit</label>
            <select
              value={settings.dimension_unit}
              onChange={(e) => setSettings({ ...settings, dimension_unit: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {DIMENSION_UNITS.map((unit) => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Date Format</label>
            <select
              value={settings.date_format}
              onChange={(e) => setSettings({ ...settings, date_format: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Invoice Prefix</label>
            <input
              type="text"
              value={settings.invoice_prefix}
              onChange={(e) => setSettings({ ...settings, invoice_prefix: e.target.value })}
              placeholder="INV-"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Order Prefix</label>
            <input
              type="text"
              value={settings.order_prefix}
              onChange={(e) => setSettings({ ...settings, order_prefix: e.target.value })}
              placeholder="ORD-"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <FileText className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">Invoice & Order Settings</h2>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Invoice Notes</label>
            <textarea
              value={settings.invoice_notes}
              onChange={(e) => setSettings({ ...settings, invoice_notes: e.target.value })}
              rows={3}
              placeholder="Default notes to appear on invoices (e.g., payment terms, thank you message)"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Terms & Conditions</label>
            <textarea
              value={settings.terms_and_conditions}
              onChange={(e) => setSettings({ ...settings, terms_and_conditions: e.target.value })}
              rows={5}
              placeholder="Your terms and conditions for orders and services"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Share2 className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">Social Media</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Facebook</label>
            <input
              type="url"
              value={settings.social_media.facebook || ''}
              onChange={(e) => setSettings({
                ...settings,
                social_media: { ...settings.social_media, facebook: e.target.value }
              })}
              placeholder="https://facebook.com/yourpage"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Instagram</label>
            <input
              type="url"
              value={settings.social_media.instagram || ''}
              onChange={(e) => setSettings({
                ...settings,
                social_media: { ...settings.social_media, instagram: e.target.value }
              })}
              placeholder="https://instagram.com/youraccount"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Pinterest</label>
            <input
              type="url"
              value={settings.social_media.pinterest || ''}
              onChange={(e) => setSettings({
                ...settings,
                social_media: { ...settings.social_media, pinterest: e.target.value }
              })}
              placeholder="https://pinterest.com/yourprofile"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">LinkedIn</label>
            <input
              type="url"
              value={settings.social_media.linkedin || ''}
              onChange={(e) => setSettings({
                ...settings,
                social_media: { ...settings.social_media, linkedin: e.target.value }
              })}
              placeholder="https://linkedin.com/company/yourcompany"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Key className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-slate-900">API Integrations</h2>
        </div>

        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900">
              <p className="font-medium mb-1">Security Notice</p>
              <p className="text-amber-700">
                API keys are sensitive credentials. Keep them secure and never share them publicly. These keys are stored encrypted in the database.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 border-b pb-2">eBay Integration</h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">eBay API Key</label>
                <div className="relative">
                  <input
                    type={showApiKeys['ebay_api_key'] ? 'text' : 'password'}
                    value={settings.ebay_api_key}
                    onChange={(e) => setSettings({ ...settings, ebay_api_key: e.target.value })}
                    placeholder="Enter your eBay API key"
                    className="w-full px-4 py-2.5 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKeys({ ...showApiKeys, ebay_api_key: !showApiKeys['ebay_api_key'] })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded"
                  >
                    {showApiKeys['ebay_api_key'] ? <EyeOff className="w-4 h-4 text-slate-600" /> : <Eye className="w-4 h-4 text-slate-600" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">eBay Affiliate ID (Optional)</label>
                <input
                  type="text"
                  value={settings.ebay_affiliate_id}
                  onChange={(e) => setSettings({ ...settings, ebay_affiliate_id: e.target.value })}
                  placeholder="Your eBay affiliate or campaign ID"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 border-b pb-2">OpenAI Integration</h3>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">OpenAI API Key</label>
              <div className="relative">
                <input
                  type={showApiKeys['openai_api_key'] ? 'text' : 'password'}
                  value={settings.openai_api_key}
                  onChange={(e) => setSettings({ ...settings, openai_api_key: e.target.value })}
                  placeholder="sk-..."
                  className="w-full px-4 py-2.5 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeys({ ...showApiKeys, openai_api_key: !showApiKeys['openai_api_key'] })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded"
                >
                  {showApiKeys['openai_api_key'] ? <EyeOff className="w-4 h-4 text-slate-600" /> : <Eye className="w-4 h-4 text-slate-600" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1">Used for AI-powered jewelry analysis and stone detection</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 border-b pb-2">Metals-API Integration</h3>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Metals API Key</label>
              <div className="relative">
                <input
                  type={showApiKeys['metals_api_key'] ? 'text' : 'password'}
                  value={settings.metals_api_key}
                  onChange={(e) => setSettings({ ...settings, metals_api_key: e.target.value })}
                  placeholder="Your Metals-API key"
                  className="w-full px-4 py-2.5 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeys({ ...showApiKeys, metals_api_key: !showApiKeys['metals_api_key'] })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded"
                >
                  {showApiKeys['metals_api_key'] ? <EyeOff className="w-4 h-4 text-slate-600" /> : <Eye className="w-4 h-4 text-slate-600" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1">Real-time precious metal prices and currency exchange rates</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 border-b pb-2">iJewel3D Integration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">iJewel API Key</label>
                <div className="relative">
                  <input
                    type={showApiKeys['ijewel_api_key'] ? 'text' : 'password'}
                    value={settings.ijewel_api_key}
                    onChange={(e) => setSettings({ ...settings, ijewel_api_key: e.target.value })}
                    placeholder="Your iJewel3D API key"
                    className="w-full px-4 py-2.5 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKeys({ ...showApiKeys, ijewel_api_key: !showApiKeys['ijewel_api_key'] })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded"
                  >
                    {showApiKeys['ijewel_api_key'] ? <EyeOff className="w-4 h-4 text-slate-600" /> : <Eye className="w-4 h-4 text-slate-600" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Workspace ID</label>
                <input
                  type="text"
                  value={settings.ijewel_workspace_id}
                  onChange={(e) => setSettings({ ...settings, ijewel_workspace_id: e.target.value })}
                  placeholder="Your workspace ID"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">Premium 3D rendering and model viewer integration</p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 border-b pb-2">Stripe Payment Integration</h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Stripe Secret Key</label>
                <div className="relative">
                  <input
                    type={showApiKeys['stripe_api_key'] ? 'text' : 'password'}
                    value={settings.stripe_api_key}
                    onChange={(e) => setSettings({ ...settings, stripe_api_key: e.target.value })}
                    placeholder="sk_live_... or sk_test_..."
                    className="w-full px-4 py-2.5 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKeys({ ...showApiKeys, stripe_api_key: !showApiKeys['stripe_api_key'] })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded"
                  >
                    {showApiKeys['stripe_api_key'] ? <EyeOff className="w-4 h-4 text-slate-600" /> : <Eye className="w-4 h-4 text-slate-600" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Stripe Publishable Key</label>
                <input
                  type="text"
                  value={settings.stripe_publishable_key}
                  onChange={(e) => setSettings({ ...settings, stripe_publishable_key: e.target.value })}
                  placeholder="pk_live_... or pk_test_..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">Accept payments for custom orders and services</p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 border-b pb-2">📧 Email Notifications (Resend)</h3>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Resend API Key</label>
              <div className="relative">
                <input
                  type={showApiKeys['resend_api_key'] ? 'text' : 'password'}
                  value={settings.resend_api_key}
                  onChange={(e) => setSettings({ ...settings, resend_api_key: e.target.value })}
                  placeholder="re_..."
                  className="w-full px-4 py-2.5 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeys({ ...showApiKeys, resend_api_key: !showApiKeys['resend_api_key'] })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded"
                >
                  {showApiKeys['resend_api_key'] ? <EyeOff className="w-4 h-4 text-slate-600" /> : <Eye className="w-4 h-4 text-slate-600" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Enables automatic emails for: New user welcome emails, Workshop order notifications, and System alerts
              </p>
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-xs text-green-800">
                  <strong>✅ Email Configuration:</strong> The system will automatically use <strong>{settings.admin_contact_email || 'admin@deseojewelry.com'}</strong> as the sender address. Make sure this email is verified in your Resend account.
                </p>
              </div>
              <div className="mt-2">
                <a
                  href="https://resend.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:text-blue-700 underline"
                >
                  Get your Resend API key →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-900">
          <p className="font-medium mb-1">Settings Auto-Save</p>
          <p className="text-blue-700">
            Changes are saved when you click the "Save Changes" button. These settings will be used throughout the application for invoices, orders, and communications.
          </p>
        </div>
      </div>

      <div className="flex justify-end pb-6">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium text-lg"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>
    </div>
  );
}

export default BusinessSettings;
