import {useState, useEffect, useRef} from 'react';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '../ui/card';
import {Button} from '../ui/button';
import {Input} from '../ui/input';
import {Label} from '../ui/label';
import {AdminSectionSkeleton} from '../ui/skeletons';
import {ADMIN_SECTIONS} from './sections';
import {AdminPage} from './AdminPage';
import {useDialog} from '../../contexts/DialogContext';
import {useBranding} from '../../contexts/BrandingContext';
import {adminApi} from '@/services/api.ts';
import {applyPrimaryColor, DEFAULT_PRIMARY_COLOR, isHexColor, previewPrimaryColor} from '@/lib/primary-color';
import {Image, Link, Loader2, Trash2, Upload} from 'lucide-react';
import type {UpdateBrandingConfigData} from '@/types';

const SOCIAL_PLATFORMS = [
    {key: 'website', label: 'Website', placeholder: 'https://yourcompany.com'},
    {key: 'github', label: 'GitHub', placeholder: 'https://github.com/yourorganization'},
    {key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourchannel'},
    {key: 'steam', label: 'Steam', placeholder: 'https://store.steampowered.com/publisher/yourpublisher'},
    {key: 'twitter', label: 'Twitter/X', placeholder: 'https://twitter.com/yourhandle'},
    {key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/yourcompany'},
    {key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourpage'},
    {key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourhandle'},
    {key: 'discord', label: 'Discord', placeholder: 'https://discord.gg/yourinvite'},
] as const;

export const BrandingConfiguration = () => {
    const {alert, toast} = useDialog();
    const {brandingConfig, refreshBranding} = useBranding();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [colorInput, setColorInput] = useState('');
    const [uploading, setUploading] = useState<{ logo: boolean; banner: boolean }>({logo: false, banner: false});
    const logoInputRef = useRef<HTMLInputElement>(null);
    const bannerInputRef = useRef<HTMLInputElement>(null);
    const [brandingForm, setBrandingForm] = useState<UpdateBrandingConfigData>({
        app_name: '',
        logo_url: null,
        social_links: null,
        client_url: null,
    });

    useEffect(() => {
        loadBrandingConfig();
    }, []);

    const loadBrandingConfig = async () => {
        setLoading(true);
        try {
            const brandingData = await adminApi.getBrandingConfig();
            setBrandingForm({
                app_name: brandingData.app_name,
                logo_url: brandingData.logo_url,
                banner_url: brandingData.banner_url,
                social_links: brandingData.social_links,
                client_url: brandingData.client_url,
            });
            setColorInput(brandingData.primary_color || '');
        } catch (error) {
            console.error('Failed to load branding config:', error);
            toast('Failed to load branding configuration.', {variant: 'destructive'});
        } finally {
            setLoading(false);
        }
    };

    const isColorValid = !colorInput || isHexColor(colorInput);

    const handleColorChange = (value: string) => {
        setColorInput(value);
        if (!value || isHexColor(value)) previewPrimaryColor(value);
    };

    const savedColor = useRef(brandingConfig?.primary_color);
    useEffect(() => {
        savedColor.current = brandingConfig?.primary_color;
    }, [brandingConfig]);
    useEffect(() => () => applyPrimaryColor(savedColor.current), []);

    const handleUpdateBranding = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!brandingForm.app_name.trim()) {
            await alert('App name is required.');
            return;
        }
        if (!isColorValid) {
            document.getElementById('primary_color')?.focus();
            return;
        }

        setSaving(true);
        try {
            await adminApi.updateBrandingConfig({...brandingForm, primary_color: colorInput || null});
            toast('Branding configuration updated successfully!', {variant: 'success'});
            await refreshBranding();
        } catch (error) {
            console.error('Failed to update branding config:', error);
            toast(error instanceof Error ? error.message : 'Failed to update branding configuration.', {variant: 'destructive'});
        } finally {
            setSaving(false);
        }
    };

    const handleSocialLinkChange = (platform: string, value: string) => {
        setBrandingForm(prev => ({
            ...prev,
            social_links: {
                ...prev.social_links,
                [platform]: value || undefined,
            }
        }));
    };

    const handleRemoveSocialLink = (platform: string) => {
        setBrandingForm(prev => {
            const newSocialLinks = {...prev.social_links};
            delete newSocialLinks[platform as keyof typeof newSocialLinks];

            const hasLinks = Object.keys(newSocialLinks).length > 0;

            return {...prev, social_links: hasLinks ? newSocialLinks : null};
        });
    };

    const getSocialLinkValue = (platform: string): string => {
        return brandingForm.social_links?.[platform as keyof typeof brandingForm.social_links] || '';
    };

    const handleFileUpload = async (type: 'logo' | 'banner', file: File) => {
        if (!file.type.startsWith('image/')) {
            toast('Please select an image file', {variant: 'destructive'});
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast('Image file size must be less than 5MB', {variant: 'destructive'});
            return;
        }

        setUploading(prev => ({...prev, [type]: true}));

        try {
            const updatedConfig = await adminApi.uploadBrandingAsset(file, type);
            setBrandingForm(prev => ({
                ...prev,
                [`${type}_url`]: updatedConfig[`${type}_url`],
            }));
            toast(`${type.charAt(0).toUpperCase() + type.slice(1)} uploaded successfully!`, {variant: 'success'});
            await refreshBranding();
        } catch (error: any) {
            console.error(`Failed to upload ${type}:`, error);
            toast(error.message || `Failed to upload ${type}`, {variant: 'destructive'});
        } finally {
            setUploading(prev => ({...prev, [type]: false}));
        }
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleFileUpload('logo', file);
        }
        if (logoInputRef.current) {
            logoInputRef.current.value = '';
        }
    };

    const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleFileUpload('banner', file);
        }
        if (bannerInputRef.current) {
            bannerInputRef.current.value = '';
        }
    };

    const handleDeleteAsset = async (type: 'logo' | 'banner') => {
        try {
            const updatedConfig = await adminApi.deleteBrandingAsset(type);
            setBrandingForm(prev => ({
                ...prev,
                [`${type}_url`]: updatedConfig[`${type}_url`],
            }));
            toast(`${type.charAt(0).toUpperCase() + type.slice(1)} removed successfully!`, {variant: 'success'});
            await refreshBranding();
        } catch (error: any) {
            console.error(`Failed to delete ${type}:`, error);
            toast(error.message || `Failed to remove ${type}`, {variant: 'destructive'});
        }
    };

    if (loading) {
        return <AdminSectionSkeleton section="branding"/>;
    }

    return (
        <AdminPage {...ADMIN_SECTIONS.branding}>
            <form onSubmit={handleUpdateBranding} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Basic Branding</CardTitle>
                        <CardDescription>
                            Configure the main branding elements of your application
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="app_name">Application Name *</Label>
                                <Input
                                    id="app_name"
                                    value={brandingForm.app_name}
                                    onChange={(e) => setBrandingForm({...brandingForm, app_name: e.target.value})}
                                    placeholder="TigerBug"
                                    required
                                    maxLength={255}
                                />
                                <p className="text-xs text-muted-foreground">
                                    This name will appear in the navigation bar and page title
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label className="flex items-center gap-2">
                                    <Upload className="h-4 w-4"/>
                                    Logo
                                </Label>
                                <div className="flex flex-col gap-3">
                                    {brandingForm.logo_url && (
                                        <div className="flex items-center gap-3 p-3 border rounded-lg">
                                            <img
                                                src={brandingForm.logo_url}
                                                alt="Current logo"
                                                className="h-12 w-12 rounded-full object-cover"
                                            />
                                            <div className="flex-1">
                                                <p className="text-sm font-medium">Current Logo</p>
                                                <p className="text-xs text-muted-foreground">Click upload to replace</p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleDeleteAsset('logo')}
                                                className="text-destructive hover:text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4"/>
                                            </Button>
                                        </div>
                                    )}
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => logoInputRef.current?.click()}
                                            disabled={uploading.logo}
                                            className="flex-1"
                                        >
                                            <Upload className="h-4 w-4"/>
                                            {uploading.logo ? 'Uploading...' : brandingForm.logo_url ? 'Replace Logo' : 'Upload Logo'}
                                        </Button>
                                    </div>
                                    <input
                                        ref={logoInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleLogoUpload}
                                        className="hidden"
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Optional: Upload your logo image. Leave empty to use the default favicon.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label className="flex items-center gap-2">
                                    <Image className="h-4 w-4"/>
                                    Banner
                                </Label>
                                <div className="flex flex-col gap-3">
                                    {brandingForm.banner_url && (
                                        <div className="flex flex-col gap-3 p-3 border rounded-lg">
                                            <img
                                                src={brandingForm.banner_url}
                                                alt="Current banner"
                                                className="w-full h-24 rounded-lg object-cover"
                                            />
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm font-medium">Current Banner</p>
                                                    <p className="text-xs text-muted-foreground">Click upload to
                                                        replace</p>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleDeleteAsset('banner')}
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4"/>
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => bannerInputRef.current?.click()}
                                            disabled={uploading.banner}
                                            className="flex-1"
                                        >
                                            <Upload className="h-4 w-4"/>
                                            {uploading.banner ? 'Uploading...' : brandingForm.banner_url ? 'Replace Banner' : 'Upload Banner'}
                                        </Button>
                                    </div>
                                    <input
                                        ref={bannerInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleBannerUpload}
                                        className="hidden"
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Optional: Upload a banner image that will be displayed on the homepage.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="primary_color">Primary color</Label>
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        type="color"
                                        aria-label="Pick primary color"
                                        value={isHexColor(colorInput) ? colorInput : DEFAULT_PRIMARY_COLOR}
                                        onChange={(e) => handleColorChange(e.target.value)}
                                        className="size-9 cursor-pointer rounded-md border border-input bg-transparent p-1"
                                    />
                                    <Input
                                        id="primary_color"
                                        aria-label="Primary color hex value"
                                        value={colorInput}
                                        onChange={(e) => handleColorChange(e.target.value)}
                                        placeholder={DEFAULT_PRIMARY_COLOR}
                                        maxLength={7}
                                        aria-invalid={!isColorValid}
                                        className="w-32 font-mono"
                                    />
                                    <Button type="button" variant="ghost" onClick={() => handleColorChange('')} disabled={!colorInput}>
                                        Reset to default
                                    </Button>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {isColorValid
                                        ? 'Used for buttons, links and highlights. The page previews it right away, saving applies it for everyone.'
                                        : 'Enter a color like #3366ff.'}
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="client_url">Client URL</Label>
                                <Input
                                    id="client_url"
                                    value={brandingForm.client_url || ''}
                                    onChange={(e) => setBrandingForm({
                                        ...brandingForm,
                                        client_url: e.target.value || null
                                    })}
                                    placeholder="http://localhost:9840"
                                    type="url"
                                    maxLength={500}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Optional: The base URL for your application (used in emails and links). If not set,
                                    the system will fall back to environment configuration.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Link className="h-5 w-5"/>
                            Social Media Links
                        </CardTitle>
                        <CardDescription>
                            Add links to your social media profiles. These will appear in the footer.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {SOCIAL_PLATFORMS.map((platform) => (
                            <div key={platform.key} className="flex items-end gap-2">
                                <div className="flex-1">
                                    <Label htmlFor={platform.key}>{platform.label}</Label>
                                    <Input
                                        id={platform.key}
                                        value={getSocialLinkValue(platform.key)}
                                        onChange={(e) => handleSocialLinkChange(platform.key, e.target.value)}
                                        placeholder={platform.placeholder}
                                        type="url"
                                        maxLength={500}
                                    />
                                </div>
                                {getSocialLinkValue(platform.key) && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleRemoveSocialLink(platform.key)}
                                        className="mb-0 self-end"
                                    >
                                        <Trash2 className="h-4 w-4"/>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <div className="sticky bottom-4 z-10 flex justify-end">
                    <Button type="submit" disabled={saving} className="shadow-lg">
                        {saving && <Loader2 className="animate-spin"/>}
                        Save changes
                    </Button>
                </div>
            </form>
        </AdminPage>
    );
};
