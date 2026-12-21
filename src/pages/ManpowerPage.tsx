import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function ManpowerPage() {
  const { siteData, lang, isRtl, openQuote } = useSite();
  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [query, setQuery] = useState('');

  const categories = siteData?.manpowerCategories ?? [];
  const sections = siteData?.sections;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .filter((cat) => selectedCatId === 'all' || cat.id === selectedCatId)
      .map((cat) => ({
        ...cat,
        roles: cat.roles.filter((role) => {
          if (!q) return true;
          return (
            role.nameEn.toLowerCase().includes(q) ||
            role.nameAr.toLowerCase().includes(q) ||
            cat.titleEn.toLowerCase().includes(q) ||
            cat.titleAr.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((cat) => cat.roles.length > 0);
  }, [categories, selectedCatId, query]);

  const totalCount = categories.reduce((acc, cat) => acc + cat.roles.length, 0);

  if (!siteData || !sections) return null;

  return (
    <div className="bg-[#F5F7FA] min-h-[70vh]">
      {/* Page Header */}
      <section className="bg-[#0B112B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-18 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <p className="text-xs font-semibold text-[#EAB308]">
              {lang === 'ar'
                ? `دليل الكوادر المتاحة · ${totalCount} تخصصاً`
                : `Available Workforce Directory · ${totalCount} Trades`}
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
              {lang === 'ar' ? 'القوى العاملة والتخصصات الفنية' : 'Available Manpower Categories'}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {lang === 'ar' ? sections.manpowerNoteAr : sections.manpowerNoteEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuote({ serviceType: 'Manpower Supply' })}
            className="px-6 py-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md whitespace-nowrap shrink-0 transition-colors self-start lg:self-auto"
          >
            {lang === 'ar' ? 'طلب تخصص مخصص' : 'Request Custom Workforce'}
          </button>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="bg-white border-b border-[#E2E7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Interactive Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCatId('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                selectedCatId === 'all'
                  ? 'bg-[#0B112B] text-white'
                  : 'bg-[#F5F7FA] text-[#4B5973] hover:text-[#0B112B]'
              }`}
            >
              {lang === 'ar' ? 'جميع الفئات' : 'All Categories'}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCatId(cat.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  selectedCatId === cat.id
                    ? 'bg-[#0B112B] text-white'
                    : 'bg-[#F5F7FA] text-[#4B5973] hover:text-[#0B112B]'
                }`}
              >
                {lang === 'ar' ? cat.titleAr : cat.titleEn}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search
              className={`w-4 h-4 text-[#4B5973] absolute top-1/2 -translate-y-1/2 ${
                isRtl ? 'right-3' : 'left-3'
              }`}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'ar' ? 'ابحث عن مهنة أو تخصص...' : 'Search trade or role...'}
              className={`w-full py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A] ${
                isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {filteredCategories.length === 0 ? (
          <div className="bg-white border border-[#E2E7F0] rounded-lg p-12 text-center space-y-3">
            <p className="text-base font-semibold text-[#0B112B]">
              {lang === 'ar' ? 'لم يتم العثور على تخصص مطابق.' : 'No matching trades found.'}
            </p>
            <p className="text-sm text-[#4B5973]">
              {lang === 'ar'
                ? 'يمكننا توفير أي تخصص غير مدرج حسب احتياج مشروعكم.'
                : 'We can source specialized trades outside this list on request.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCatId('all');
              }}
              className="px-4 py-2 text-sm font-semibold text-[#1B3E7A] hover:underline"
            >
              {lang === 'ar' ? 'إعادة ضبط البحث' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredCategories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden flex flex-col"
              >
                <div className="px-6 py-4 bg-[#1B3E7A] text-white flex items-baseline justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold">
                      {lang === 'ar' ? cat.titleAr : cat.titleEn}
                    </h2>
                    <p className="text-xs text-slate-200 mt-0.5">
                      {lang === 'ar' ? cat.descriptionAr : cat.descriptionEn}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[#EAB308] shrink-0">
                    {cat.roles.length}
                  </span>
                </div>

                <ul className="divide-y divide-[#E2E7F0] flex-1">
                  {cat.roles.map((role) => {
                    const roleLabel = lang === 'ar' ? role.nameAr : role.nameEn;
                    return (
                      <li
                        key={role.id}
                        className="px-6 py-3 flex items-center justify-between gap-4 hover:bg-[#F5F7FA] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#121B33]">{roleLabel}</p>
                          <p className="text-xs text-[#4B5973]">
                            {role.available
                              ? lang === 'ar'
                                ? 'متوفر للحشد'
                                : 'Ready to mobilize'
                              : lang === 'ar'
                              ? 'حسب الطلب المسبق'
                              : 'On advance request'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openQuote({
                              serviceType: 'Manpower Supply',
                              tradeOrCategory: `${cat.titleEn} — ${role.nameEn}`,
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3E7A] hover:text-[#0B112B] whitespace-nowrap shrink-0"
                        >
                          <span>{lang === 'ar' ? 'اطلب' : 'Request'}</span>
                          <ArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Custom Manpower Note */}
        <div className="mt-10 bg-[#0B112B] text-white rounded-lg p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <h3 className="text-lg font-bold">
              {lang === 'ar' ? 'هل تحتاج إلى تخصص غير مدرج؟' : 'Need a Specialized Trade Not Listed?'}
            </h3>
            <p className="text-sm text-slate-300">
              {lang === 'ar' ? sections.manpowerNoteAr : sections.manpowerNoteEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuote({ serviceType: 'Manpower Supply' })}
            className="px-5 py-2.5 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md whitespace-nowrap shrink-0 transition-colors"
          >
            {lang === 'ar' ? 'أرسل متطلباتك' : 'Send Requirements'}
          </button>
        </div>
      </section>
    </div>
  );
}
