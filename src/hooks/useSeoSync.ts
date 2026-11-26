import { useEffect } from 'react';
import { SiteConfig } from '../types/admin';
import { Lang } from '../data/divingData';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function extractNumericPrice(priceText: string): string | undefined {
  const cleaned = priceText.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return cleaned ? cleaned[0] : undefined;
}

export function useSeoSync(config: SiteConfig, language: Lang, isAdmin: boolean) {
  useEffect(() => {
    const isAr = language === 'ar';
    const host = window.location.hostname;
    const isPrimaryDomain = host.includes('riwaalfan.com');
    const origin = isPrimaryDomain ? 'https://riwaalfan.com' : window.location.origin;
    const cleanPath = isAdmin ? '/admin' : '/';
    const canonicalUrl = `${origin}${cleanPath}`;

    const brandNameAr = config.brand?.centerNameAr || 'رواء الفن';
    const brandNameEn = config.brand?.centerNameEn || 'Riwa Alfan';
    const locationAr = config.brand?.locationAr || 'أبحر الشمالية - جدة';
    const locationEn = config.brand?.locationEn || 'North Obhur - Jeddah';

    const title = isAdmin
      ? `${isAr ? 'لوحة الإدارة' : 'Admin Dashboard'} | ${isAr ? brandNameAr : brandNameEn}`
      : isAr
      ? `${brandNameAr} للغوص والسباحة | دورات غوص PADI وتعليم السباحة بجدة`
      : `${brandNameEn} | Scuba Diving PADI & Swimming Training in Jeddah`;

    const description = isAdmin
      ? `لوحة التحكم الإدارية لمركز ${brandNameAr} للغوص والسباحة بجدة.`
      : isAr
      ? `${brandNameAr} في ${locationAr}: دورات الغوص المعتمدة PADI، تجربة الغوص للمبتدئين، وتعليم وتدريب السباحة للرجال والنساء في مسابح خاصة ورحلات البحر الأحمر.`
      : `${brandNameEn} in ${locationEn}: Certified PADI scuba diving courses, Discover Scuba, and swimming training for men & women in private pools and the Red Sea.`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta(
      'name',
      'keywords',
      isAr
        ? `${brandNameAr}, ${brandNameAr} للغوص والسباحة, ${brandNameAr} للغوص, تعليم السباحة جدة, تدريب السباحة جدة, دورات سباحة جدة, تعليم سباحة نسائي جدة, تعليم السباحة للكبار جدة, كسر حاجز الخوف من الماء, دورات غوص جدة, تعليم الغوص جدة, تجربة الغوص جدة, دورات PADI جدة, غواص المياه المفتوحة, تدريب غوص نسائي جدة, غوص أبحر الشمالية, رحلات غوص البحر الأحمر, ${brandNameEn}, scuba diving Jeddah, swimming lessons Jeddah`
        : `${brandNameEn}, ${brandNameEn} Diving & Swimming, scuba diving Jeddah, swimming lessons Jeddah, swimming training Jeddah, PADI courses Jeddah, Discover Scuba Diving Jeddah, Open Water Diver Jeddah, Red Sea diving Obhur`
    );
    upsertMeta('name', 'author', `${brandNameAr} للغوص والسباحة - ${brandNameEn}`);
    upsertMeta(
      'name',
      'robots',
      isAdmin
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    upsertCanonical(canonicalUrl);

    // OpenGraph & Twitter sync
    const coverImage = `${origin}/og-cover.jpg`;
    const logoImage = `${origin}/pwa-512x512.png`;

    upsertMeta('property', 'og:site_name', isAr ? brandNameAr : brandNameEn);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', coverImage);
    upsertMeta('property', 'og:locale', isAr ? 'ar_SA' : 'en_US');

    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:url', canonicalUrl);
    upsertMeta('name', 'twitter:image', coverImage);

    if (isAdmin) {
      return;
    }

    // Structured data (@graph: WebSite, WebPage, SportsActivityLocation + LocalBusiness, OfferCatalog, Course[], FAQPage)
    const socialUrls = [
      config.socialLinks?.instagram,
      config.socialLinks?.tiktok,
      config.socialLinks?.snapchat,
      config.socialLinks?.twitter,
      config.socialLinks?.youtube,
    ].filter((u): u is string => Boolean(u && u.trim()));

    const courses = config.courses || [];
    const faqs = config.faqs || [];

    const offerCatalogItems = courses.map((course, idx) => {
      const numericPrice = extractNumericPrice(course.price.ar || course.price.en);
      return {
        '@type': 'Offer',
        ...(numericPrice ? { price: numericPrice, priceCurrency: 'SAR' } : {}),
        availability: 'https://schema.org/InStock',
        url: `${origin}/#courses`,
        itemOffered: {
          '@type': 'Service',
          name: `${idx + 1}- ${course.title[language]}`,
          description: course.summary[language],
          provider: { '@id': `${origin}/#organization` },
        },
      };
    });

    offerCatalogItems.push({
      '@type': 'Offer',
      availability: 'https://schema.org/InStock',
      url: `${origin}/#courses`,
      itemOffered: {
        '@type': 'Service',
        name: isAr
          ? 'تعليم وتدريب السباحة وتأهيل المبتدئين في جدة'
          : 'Swimming Lessons & Water Confidence Training in Jeddah',
        description: isAr
          ? 'تدريب عملي صبور لتعليم السباحة، إتقان الطفو والتنفس في الماء، وكسر حاجز الخوف من الماء في مسابح تدريبية خاصة بجدة للرجال والنساء.'
          : 'Patient swimming lessons, floating, water confidence, and beginner training in private pools in Jeddah for men and women.',
        provider: { '@id': `${origin}/#organization` },
      },
    });

    if (config.femaleInstructor?.enabled !== false) {
      offerCatalogItems.push({
        '@type': 'Offer',
        availability: 'https://schema.org/InStock',
        url: `${origin}/#instructor`,
        itemOffered: {
          '@type': 'Service',
          name: isAr
            ? 'القسم النسائي لتدريب الغوص والسباحة في جدة'
            : "Private Women's Diving & Swimming Training in Jeddah",
          description: isAr
            ? config.femaleInstructor?.bioAr || 'برامج تدريب غوص وسباحة نسائية بإشراف مدربات PADI معتمدات في مسابح خاصة مغلقة بجدة.'
            : config.femaleInstructor?.bioEn || 'Private women scuba and swimming courses by certified female PADI instructors in Jeddah.',
          provider: { '@id': `${origin}/#organization` },
        },
      });
    }

    const courseEntities = courses.slice(0, 3).map((course) => {
      const numericPrice = extractNumericPrice(course.price.ar || course.price.en);
      return {
        '@type': 'Course',
        name: course.title[language],
        description: course.summary[language],
        provider: {
          '@type': 'Organization',
          name: `${brandNameAr} للغوص والسباحة - ${brandNameEn}`,
          sameAs: origin,
        },
        ...(numericPrice
          ? {
              offers: {
                '@type': 'Offer',
                category: 'Paid',
                price: numericPrice,
                priceCurrency: 'SAR',
              },
            }
          : {}),
      };
    });

    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          url: `${origin}/`,
          name: brandNameAr,
          alternateName: [
            `${brandNameAr} للغوص والسباحة`,
            `${brandNameAr} للغوص`,
            `مركز ${brandNameAr} للغوص والسباحة`,
            brandNameEn,
            `${brandNameEn} Diving & Swimming`,
          ],
          inLanguage: ['ar', 'en'],
          publisher: { '@id': `${origin}/#organization` },
        },
        {
          '@type': 'WebPage',
          '@id': `${origin}/#webpage`,
          url: `${origin}/`,
          name: title,
          description,
          inLanguage: isAr ? 'ar' : 'en',
          isPartOf: { '@id': `${origin}/#website` },
          about: { '@id': `${origin}/#organization` },
          primaryImageOfPage: {
            '@type': 'ImageObject',
            url: coverImage,
            width: 1200,
            height: 630,
          },
        },
        {
          '@type': ['SportsActivityLocation', 'LocalBusiness'],
          '@id': `${origin}/#organization`,
          name: `${brandNameAr} للغوص والسباحة`,
          alternateName: [
            brandNameAr,
            `${brandNameAr} للغوص`,
            `مركز ${brandNameAr} للغوص والسباحة`,
            brandNameEn,
            `${brandNameEn} Diving & Swimming`,
          ],
          url: `${origin}/`,
          description,
          knowsAbout: [
            'تعليم الغوص',
            'دورات الغوص PADI',
            'تجربة الغوص في جدة',
            'تعليم السباحة',
            'تدريب السباحة للمبتدئين',
            'تعليم السباحة للرجال والنساء في جدة',
            'كسر حاجز الخوف من الماء والطفو',
            'غوص البحر الأحمر',
            'Scuba Diving Jeddah',
            'Swimming Lessons Jeddah',
          ],
          logo: {
            '@type': 'ImageObject',
            url: logoImage,
            width: 512,
            height: 512,
          },
          image: [coverImage, logoImage],
          telephone: config.brand?.phone || '+966530549675',
          email: config.brand?.email || 'Riwaalfan@gmail.com',
          priceRange: '$$',
          address: {
            '@type': 'PostalAddress',
            streetAddress: locationAr,
            addressLocality: 'جدة',
            addressRegion: 'منطقة مكة المكرمة',
            addressCountry: 'SA',
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: 21.741,
            longitude: 39.092,
          },
          openingHoursSpecification: [
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
              opens: '08:00',
              closes: '22:00',
            },
          ],
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: config.brand?.phone || '+966530549675',
            contactType: 'customer service',
            areaServed: 'SA',
            availableLanguage: ['ar', 'en'],
          },
          areaServed: [
            { '@type': 'City', name: 'جدة' },
            { '@type': 'Place', name: 'أبحر الشمالية' },
            { '@type': 'Place', name: 'البحر الأحمر' },
          ],
          ...(socialUrls.length > 0 ? { sameAs: socialUrls } : {}),
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: isAr
              ? `برامج ودورات الغوص والسباحة في ${brandNameAr} بجدة`
              : `Certified PADI Diving & Swimming Programs at ${brandNameEn} Jeddah`,
            itemListElement: offerCatalogItems,
          },
        },
        ...courseEntities,
        ...(faqs.length > 0
          ? [
              {
                '@type': 'FAQPage',
                '@id': `${origin}/#faq`,
                mainEntity: faqs.slice(0, 6).map((item) => ({
                  '@type': 'Question',
                  name: item.question[language],
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: item.answer[language],
                  },
                })),
              },
            ]
          : []),
      ],
    };

    let script = document.getElementById('riwa-structured-data') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'riwa-structured-data';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(structuredData);
  }, [config, language, isAdmin]);
}
