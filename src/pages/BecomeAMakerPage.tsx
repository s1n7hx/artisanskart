import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  fetchAllMakerApplications,
  submitMakerAdditionalInfo,
  submitMakerApplication,
} from '../services/supabase';
import { MultiImageUploader } from '../components/MultiImageUploader';
import { MakerApplicationRecord, maskEmail } from '../types';
import { SEO } from '../components/SEO';
import {
  Hammer,
  Sparkles,
  Phone,
  Mail,
  User,
  Palette,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Building2,
  Coins,
  Send,
  Image as ImageIcon,
  EyeOff,
  FileQuestion,
  ShieldAlert,
  RotateCcw,
} from 'lucide-react';

const CRAFT_CATEGORIES = [
  'Clay Crafts & Pottery',
  'Hand-painted Cards & Prints',
  'Accessories & Jewelry',
  'Keychains & Charms',
  'Crochet & Macramé',
  'Textiles & Handloom',
  'Woodwork & Carving',
  'Metalwork & Brass',
  'Other Handmade Crafts',
];

export const BecomeAMakerPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, userRole, userStatus, showToast, makerEarningPercent } = useApp();

  const [existingApplication, setExistingApplication] = useState<MakerApplicationRecord | null>(null);
  const [loadingApp, setLoadingApp] = useState(false);
  const [allowReapply, setAllowReapply] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Follow-up info response state
  const [infoResponseText, setInfoResponseText] = useState('');
  const [infoPhone, setInfoPhone] = useState('');
  const [infoExtraPhotos, setInfoExtraPhotos] = useState<string[]>([]);
  const [submittingInfo, setSubmittingInfo] = useState(false);

  // New application form fields
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState('');
  const [studioName, setStudioName] = useState('');
  const [category, setCategory] = useState(CRAFT_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [primaryPhoto, setPrimaryPhoto] = useState<string>('');
  const [hidePhoto, setHidePhoto] = useState<boolean>(false);

  useEffect(() => {
    if (currentUser?.name && !fullName) {
      setFullName(currentUser.name);
    }
    if (currentUser?.email && !email) {
      setEmail(currentUser.email);
    }
  }, [currentUser]);

  const loadExistingApp = async () => {
    if (!currentUser?.id && !currentUser?.email) return;
    setLoadingApp(true);
    try {
      const apps = await fetchAllMakerApplications({ mine: true });
      if (apps && apps.length > 0) {
        const active = apps.find((a) =>
          ['pending', 'under_review', 'additional_info_required'].includes(a.status)
        );
        setExistingApplication(active || apps[0]);
        setAllowReapply(false);
      }
    } catch (err: any) {
      console.warn('Could not load maker applications:', err?.message);
    } finally {
      setLoadingApp(false);
    }
  };

  useEffect(() => {
    loadExistingApp();
  }, [currentUser?.id, currentUser?.email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!currentUser) {
      navigate('/login?redirectTo=/become-a-maker');
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedStudio = studioName.trim();
    const trimmedMsg = message.trim();

    if (!trimmedName) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    const cleanedPhone = trimmedPhone.replace(/[\s\-\(\)\+]/g, '');
    if (!cleanedPhone || cleanedPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit contact phone number.');
      return;
    }

    if (trimmedMsg.length < 20) {
      setErrorMsg('Please provide a description of your handmade craft (at least 20 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        applicant_id: currentUser.id,
        user_id: currentUser.id,
        full_name: trimmedName,
        applicant_name: trimmedName,
        email: trimmedEmail,
        applicant_email: trimmedEmail,
        phone: trimmedPhone,
        applicant_phone: trimmedPhone,
        craft_type: category,
        category,
        school: trimmedStudio || `${trimmedName}'s Studio`,
        studio_name: trimmedStudio || `${trimmedName}'s Studio`,
        message: trimmedMsg,
        description: trimmedMsg,
        photos: photos.filter(Boolean),
        hidePhoto,
      };

      const appResult = await submitMakerApplication(payload);
      setExistingApplication(appResult);
      setAllowReapply(false);
      setSuccessMsg('Your application has been saved and queued for admin verification!');
      showToast('Maker application submitted!', 'sparkles');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingApplication) return;
    setErrorMsg(null);
    const cleanText = infoResponseText.trim();
    if (!cleanText || cleanText.length < 10) {
      setErrorMsg('Please provide at least 10 characters explaining your response.');
      return;
    }

    setSubmittingInfo(true);
    try {
      const updated = await submitMakerAdditionalInfo({
        id: existingApplication.id,
        additionalInfoResponse: cleanText,
        phone: infoPhone.trim() || undefined,
        photos: infoExtraPhotos.length > 0 ? infoExtraPhotos : undefined,
      });
      setExistingApplication(updated);
      setInfoResponseText('');
      setInfoExtraPhotos([]);
      showToast('Additional details submitted! Application is back under review.', 'check-circle-2');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit additional details.');
    } finally {
      setSubmittingInfo(false);
    }
  };

  const isMakerSuspended =
    userRole === 'maker' &&
    (userStatus !== 'approved' || currentUser?.isActive === false);

  const isApprovedActiveMaker =
    userRole === 'maker' && userStatus === 'approved' && currentUser?.isActive !== false;

  const isInActiveReview =
    existingApplication &&
    ['pending', 'under_review', 'additional_info_required'].includes(existingApplication.status);

  const isRejectedView =
    existingApplication &&
    existingApplication.status === 'rejected' &&
    !allowReapply;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 py-12 px-4 sm:px-6 lg:px-8">
      <SEO
        title="Sell Handmade Crafts Online in India — Become an Artisan Maker | ArtisansKart"
        description="Join ArtisansKart as an independent artisan, craft studio, or creator. Sell handmade home decor, pottery, crochet, and art across India with fair payouts and zero listing fees."
        canonicalPath="/become-a-maker"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Become a Maker', path: '/become-a-maker' },
        ]}
      />
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C85A32]/10 text-[#C85A32] text-xs font-bold">
            <Sparkles className="w-4 h-4" />
            <span>Independent &amp; Artisan Creator Program</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Apply to Become an ArtisansKart Maker
          </h1>
          <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Showcase your handcrafted creations, pottery, textiles, and art. Receive {makerEarningPercent}% fair payouts directly to your account with zero upfront listing fees.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#e7e0d8] shadow-xs space-y-2">
            <div className="w-8 h-8 rounded-xl bg-[#C85A32]/10 flex items-center justify-center text-[#C85A32]">
              <Palette className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-slate-900">Curated Creator Profile</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Showcase your studio, craft heritage, and process stories to authentic patrons across India.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#e7e0d8] shadow-xs space-y-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Coins className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-slate-900">{makerEarningPercent}% Fair-Trade Payout</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Fast, direct deposits to your bank or UPI ID upon delivery confirmation.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#e7e0d8] shadow-xs space-y-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-slate-900">Verified Artisan Badge</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Every maker is verified by our administrative team to ensure genuine craftsmanship.
            </p>
          </div>
        </div>

        {!currentUser ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#e7e0d8] shadow-sm text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
              <Hammer className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">Sign In to Apply</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                To submit a maker application, you must sign in first so we can verify your identity and link your application securely to your account.
              </p>
            </div>
            <Link
              to="/login?redirectTo=/become-a-maker"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold text-sm shadow-sm transition cursor-pointer"
            >
              <span>Sign in with Google to Apply</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : isMakerSuspended ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-red-200 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <span className="px-3 py-1 rounded-full bg-red-100 text-red-800 text-[11px] font-extrabold uppercase">
                Maker Account Suspended
              </span>
              <h2 className="text-xl font-bold text-slate-900">Your Studio Access is Paused</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Your Maker privileges are currently paused. Please reach out to our team if you need assistance reactivating your studio.
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold text-xs shadow-sm transition"
            >
              Contact Support
            </Link>
          </div>
        ) : isApprovedActiveMaker ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-emerald-200 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold uppercase">
                Active Artisan Maker
              </span>
              <h2 className="text-xl font-bold text-slate-900">You are an Approved Maker!</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Your maker workspace is active. You can accept incoming orders, manage dispatches, and check your earnings directly.
              </p>
            </div>
            <div className="pt-2">
              <Link
                to="/maker"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition"
              >
                <Hammer className="w-4 h-4 text-[#C85A32]" />
                <span>Go to Maker Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : loadingApp ? (
          <div className="bg-white rounded-3xl p-10 border border-[#e7e0d8] text-center text-xs text-slate-500">
            Checking your maker application status...
          </div>
        ) : isInActiveReview && existingApplication ? (
          <div
            className={`bg-white rounded-3xl p-8 sm:p-10 border shadow-sm space-y-6 ${
              existingApplication.status === 'additional_info_required'
                ? 'border-purple-200'
                : existingApplication.status === 'under_review'
                ? 'border-blue-200'
                : 'border-amber-200'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                    existingApplication.status === 'additional_info_required'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : existingApplication.status === 'under_review'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-amber-50 text-amber-600 border-amber-200'
                  }`}
                >
                  {existingApplication.status === 'additional_info_required' ? (
                    <FileQuestion className="w-6 h-6" />
                  ) : (
                    <Clock className="w-6 h-6" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-slate-900">
                      {existingApplication.status === 'additional_info_required'
                        ? 'Additional Details Requested'
                        : existingApplication.status === 'under_review'
                        ? 'Application Actively Under Review'
                        : 'Application Pending Review'}
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        existingApplication.status === 'additional_info_required'
                          ? 'bg-purple-100 text-purple-800'
                          : existingApplication.status === 'under_review'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {existingApplication.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Submitted on{' '}
                    <strong>
                      {new Date(existingApplication.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </strong>
                    .
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={loadExistingApp}
                className="p-2 rounded-xl border border-[#e7e0d8] text-slate-500 hover:text-slate-800 cursor-pointer"
                title="Refresh application status"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {existingApplication.status === 'additional_info_required' && (
              <div className="p-5 rounded-2xl bg-purple-50 border border-purple-200 space-y-4">
                <div>
                  <span className="text-[10px] font-black uppercase text-purple-700 block">
                    Reviewer Request:
                  </span>
                  <p className="text-xs font-semibold text-purple-950 mt-1">
                    {existingApplication.requested_info ||
                      'Our review team requested additional information about your crafts.'}
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleFollowUpSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Your Response / Additional Craft Details *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={infoResponseText}
                      onChange={(e) => setInfoResponseText(e.target.value)}
                      placeholder="Reply to the reviewer's request with details about materials, studio workflow, or packaging..."
                      className="w-full p-3 rounded-xl border border-purple-300 bg-white text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Update Phone (Optional)
                      </label>
                      <input
                        type="tel"
                        value={infoPhone}
                        onChange={(e) => setInfoPhone(e.target.value)}
                        placeholder="+91 ..."
                        className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white"
                      />
                    </div>
                  </div>
                  <MultiImageUploader
                    images={infoExtraPhotos}
                    primaryImage=""
                    onChange={(imgs) => setInfoExtraPhotos(imgs)}
                    maxImages={4}
                    minImages={0}
                    label="Add More Craft Photos (Optional)"
                    helperText="Attach up to 4 additional photos if requested."
                  />
                  <button
                    type="submit"
                    disabled={submittingInfo}
                    className="px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submittingInfo ? 'Submitting...' : 'Submit Requested Details'}</span>
                  </button>
                </form>
              </div>
            )}

            <div className="bg-[#FAF9F6] p-5 rounded-2xl border border-[#e7e0d8] space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-[#e7e0d8] pb-2">
                <span className="text-slate-500">Applicant Name:</span>
                <span className="font-bold text-slate-800">
                  {existingApplication.applicant_name || currentUser.name}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#e7e0d8] pb-2">
                <span className="text-slate-500">Email Address:</span>
                <span className="font-bold text-slate-800">
                  {maskEmail(existingApplication.applicant_email || currentUser.email)}
                </span>
              </div>
              {(existingApplication.phone || existingApplication.applicant_phone) && (
                <div className="flex justify-between border-b border-[#e7e0d8] pb-2">
                  <span className="text-slate-500">Contact Phone:</span>
                  <span className="font-bold text-slate-800">
                    {existingApplication.phone || existingApplication.applicant_phone}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-b border-[#e7e0d8] pb-2">
                <span className="text-slate-500">Studio / Brand:</span>
                <span className="font-bold text-slate-800">
                  {existingApplication.school || existingApplication.studio_name || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#e7e0d8] pb-2">
                <span className="text-slate-500">Craft Category:</span>
                <span className="font-bold text-[#C85A32]">
                  {existingApplication.craft_type ||
                    existingApplication.category ||
                    existingApplication.grade_class}
                </span>
              </div>
              {(existingApplication.message || existingApplication.description) && (
                <div className="pt-1">
                  <span className="text-slate-500 block mb-1">Your Submission Statement:</span>
                  <p className="italic text-slate-700 bg-white p-3 rounded-xl border border-[#e7e0d8]">
                    "{existingApplication.message || existingApplication.description}"
                  </p>
                </div>
              )}

              {Array.isArray(existingApplication.photos) &&
                existingApplication.photos.length > 0 && (
                  <div className="pt-2">
                    <span className="text-slate-500 block mb-2 font-bold">
                      Uploaded Craft Photos ({existingApplication.photos.length}):
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {existingApplication.photos.map((photoUrl: string, idx: number) => (
                        <a
                          key={idx}
                          href={photoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 block hover:scale-105 transition"
                        >
                          <img
                            src={photoUrl}
                            alt={`Craft ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Your role stays <strong>Customer</strong> until verification completes. Once approved, your account automatically unlocks <strong>/maker</strong>.
              </span>
            </div>
          </div>
        ) : isRejectedView && existingApplication ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-rose-200 shadow-sm space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-200">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold uppercase">
                  Application Not Approved
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  Previous Maker Application Status
                </h2>
                <p className="text-xs text-slate-500">
                  Reviewed on{' '}
                  {existingApplication.reviewed_at
                    ? new Date(existingApplication.reviewed_at).toLocaleDateString('en-IN')
                    : new Date(existingApplication.created_at).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>

            {existingApplication.rejection_reason && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                <span className="text-[10px] font-black uppercase text-rose-700 block">
                  Reason Provided:
                </span>
                <p className="mt-1">{existingApplication.rejection_reason}</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setAllowReapply(true)}
              className="px-5 py-3 rounded-full bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold text-xs cursor-pointer inline-flex items-center gap-2"
            >
              <Hammer className="w-4 h-4" />
              <span>Submit a New Maker Application</span>
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#e7e0d8] shadow-sm space-y-6">
            <div className="space-y-1">
              <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Hammer className="w-5 h-5 text-[#C85A32]" />
                <span>Submit Maker Application</span>
              </h2>
              <p className="text-xs text-slate-500">
                Logged in as <strong className="text-slate-700">{currentUser.name}</strong> ({maskEmail(currentUser.email)}). Please complete your artisan profile details below.
              </p>
            </div>

            {errorMsg && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aditi Sharma"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-hidden focus:border-[#C85A32] bg-[#FAF9F6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. aditi@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-hidden focus:border-[#C85A32] bg-[#FAF9F6]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Contact Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-hidden focus:border-[#C85A32] bg-[#FAF9F6]"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Used for order dispatch notifications &amp; logistics coordination.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Studio / Brand / Guild Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studioName}
                      onChange={(e) => setStudioName(e.target.value)}
                      placeholder="e.g. Earthcraft Studio, Clay Creations"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-hidden focus:border-[#C85A32] bg-[#FAF9F6]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Primary Craft Category *
                </label>
                <div className="relative">
                  <Palette className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-hidden focus:border-[#C85A32] bg-[#FAF9F6] cursor-pointer"
                  >
                    {CRAFT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Craft Description &amp; Artist Statement *
                </label>
                <div className="relative">
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe what handmade items you craft (materials, techniques, dimensions, studio experience), and what you plan to offer on ArtisansKart..."
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-hidden focus:border-[#C85A32] bg-[#FAF9F6] resize-none"
                  />
                </div>
                <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1">
                  <span>Minimum 20 characters describing your craft.</span>
                  <span
                    className={
                      message.trim().length >= 20 ? 'text-emerald-600 font-bold' : 'text-slate-400'
                    }
                  >
                    {message.trim().length} characters
                  </span>
                </div>
              </div>

              <div className="p-4 bg-[#FAF9F6] rounded-2xl border border-[#e7e0d8] space-y-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#C85A32]" />
                  <span className="text-xs font-bold text-slate-800">
                    Craft Sample Photographs (Optional but Recommended)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Upload photos of your handmade crafts or studio pieces to help our team verify and approve your studio.
                </p>

                <MultiImageUploader
                  images={photos}
                  primaryImage={primaryPhoto}
                  onChange={(imgs, primary) => {
                    setPhotos(imgs);
                    setPrimaryPhoto(primary);
                  }}
                  maxImages={6}
                  minImages={0}
                  label="Sample Craft Pictures"
                  helperText="Upload up to 6 pictures of your crafts or workspace."
                />
              </div>

              <label
                htmlFor="hideMakerPhotoCheckbox"
                className="flex items-start gap-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] hover:border-[#C85A32]/50 transition cursor-pointer"
              >
                <input
                  id="hideMakerPhotoCheckbox"
                  type="checkbox"
                  checked={hidePhoto}
                  onChange={(e) => setHidePhoto(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C85A32] rounded cursor-pointer shrink-0"
                />
                <div className="space-y-0.5 text-xs">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-[#C85A32]" />
                    Hide my personal profile photo on public maker pages
                  </span>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Display your clean studio monogram instead of your account photo across ArtisansKart. You can change this anytime in your Maker Studio.
                  </p>
                </div>
              </label>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#C85A32] shrink-0 mt-0.5" />
                <span>
                  Submitting this application does not automatically grant Maker privileges. Once reviewed and approved, your account will be upgraded to <strong>Maker</strong>.
                </span>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-full bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer btn-press disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting Application...' : 'Submit Maker Application'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
