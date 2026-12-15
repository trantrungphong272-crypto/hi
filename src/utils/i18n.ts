export const LANG_STORAGE_KEY = 'ttp-lang';

export type Language = 'vi' | 'en';

export interface TranslationBundle {
  metaTitle: string;
  nav: {
    brandAria: string;
    mainAria: string;
    home: string;
    about: string;
    skills: string;
    quotes: string;
    contact: string;
    langBtnText: string;
    langBtnAria: string;
    themeToLightAria: string;
    themeToDarkAria: string;
    openMenuAria: string;
    closeMenuAria: string;
    mobileAria: string;
    dockAria: string;
    customizeColors: string;
    customizeColorsHint: string;
  };
  hero: {
    badge: string;
    greetingPrefix: string;
    rolesAria: string;
    roles: string[];
    leadBeforeAge: string;
    ageLocation: string;
    leadBetween: string;
    twoYears: string;
    leadBetween2: string;
    football: string;
    leadBetween3: string;
    redHero: string;
    leadAfter: string;
    statYears: string;
    statAge: string;
    statFocus: string;
    ctaSkills: string;
    ctaContact: string;
    avatarAlt: string;
  };
  about: {
    kicker: string;
    title: string;
    desc: string;
    cards: Array<{ icon: string; title: string; desc: string }>;
  };
  skills: {
    kicker: string;
    title: string;
    desc: string;
    items: Array<{ name: string; level: number }>;
  };
  quotes: {
    kicker: string;
    title: string;
    items: Array<{ text: string; author: string }>;
  };
  contact: {
    codeLabel: string;
    title: string;
    desc: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitIdle: string;
    submitSending: string;
    submitCooldown: string;
    formInvalidAlert: string;
    submitSuccessFallback: string;
    submitErrorFallback: string;
    networkErrorAlert: string;
    emailjsMissingConfig: string;
  };
  footer: {
    madeWith: string;
    madeSuffix: string;
    quickLinksAria: string;
    emailLink: string;
  };
  customizer: {
    dialogAria: string;
    title: string;
    hintToggle: string;
    hintClose: string;
    closeAria: string;
    closeTitle: string;
    autoSaveNote: string;
    livePreviewLabel: string;
    livePreviewTitle: string;
    livePreviewAction: string;
    applyBtn: string;
    appliedBtn: string;
    resetBtn: string;
    backgroundEffectsLabel: string;
    backgroundEffectsHint: string;
    backgroundEffectsOn: string;
    backgroundEffectsOff: string;
    fieldLabels: {
      accent: string;
      accent2: string;
      accent3: string;
      accentWarm: string;
      bg: string;
      particle: string;
    };
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  vi: {
    metaTitle: 'Trần Trung Phong — Fullstack Developer',
    nav: {
      brandAria: 'Trần Trung Phong — về đầu trang',
      mainAria: 'Điều hướng chính',
      home: 'Trang chủ',
      about: 'Giới thiệu',
      skills: 'Kỹ năng',
      quotes: 'Triết lý',
      contact: 'Liên hệ',
      langBtnText: 'VI',
      langBtnAria: 'Đổi sang tiếng Anh (Switch to English)',
      themeToLightAria: 'Chuyển sang giao diện sáng',
      themeToDarkAria: 'Chuyển sang giao diện tối',
      openMenuAria: 'Mở menu tùy chỉnh',
      closeMenuAria: 'Đóng menu tùy chỉnh',
      mobileAria: 'Menu tùy chỉnh bảng màu',
      dockAria: 'Thanh điều hướng nhanh',
      customizeColors: 'Tùy chỉnh bảng màu',
      customizeColorsHint: 'Màu chủ đạo, màu nền & xem trước trực tiếp',
    },
    hero: {
      badge: 'Đang học & sẵn sàng cho dự án mới',
      greetingPrefix: 'Mình là ',
      rolesAria: 'Vai trò hiện tại',
      roles: [
        'Fullstack Developer',
        'Python / C++ Developer',
        'Cầu thủ bóng đá đường phố Brazil',
        'Siêu nhân đỏ 🕷️',
        'Người theo đuổi ngành IT',
      ],
      leadBeforeAge: '13 tuổi, sống tại ',
      ageLocation: 'Cam Lâm, Khánh Hòa',
      leadBetween: '. Mình đã học code khoảng ',
      twoYears: '2 năm',
      leadBetween2:
        ' và đang trên con đường trở thành một lập trình viên IT thực thụ. Ngoài code, mình mê ',
      football: 'đá bóng đường phố kiểu Brazil',
      leadBetween3: ' và luôn thích hoá thân thành ',
      redHero: '“siêu nhân đỏ”',
      leadAfter: ' — kiểu người luôn sẵn sàng giúp đỡ và bảo vệ mọi người.',
      statYears: 'Năm học code',
      statAge: 'Tuổi',
      statFocus: 'Định hướng',
      ctaSkills: 'Xem kỹ năng',
      ctaContact: 'Liên hệ với mình',
      avatarAlt: 'Ảnh đại diện Trần Trung Phong',
    },
    about: {
      kicker: 'Giới thiệu',
      title: 'Một chút về mình',
      desc: 'Mình là Trần Trung Phong, 13 tuổi, sống tại Cam Lâm, Khánh Hòa. Khoảng 2 năm nay mình tự học code mỗi ngày, và càng học càng thấy mê — vì code cho mình khả năng biến ý tưởng thành thứ chạy được thật.',
      cards: [
        {
          icon: '🎂',
          title: '13 tuổi · Cam Lâm',
          desc: 'Sinh ra và lớn lên ở Cam Lâm, Khánh Hòa. Tuổi còn nhỏ nhưng đam mê code thì không nhỏ chút nào.',
        },
        {
          icon: '💻',
          title: '2 năm học code',
          desc: 'Tự học HTML, CSS, JavaScript, Python và C++. Thích nhất là những bài toán khó, phải ngồi suy nghĩ cả buổi.',
        },
        {
          icon: '🎯',
          title: 'Định hướng IT',
          desc: 'Mục tiêu là trở thành lập trình viên chuyên nghiệp, làm ra những sản phẩm thật sự có ích cho mọi người.',
        },
        {
          icon: '🕷️',
          title: 'Siêu nhân đỏ',
          desc: 'Mình thích tinh thần của “siêu nhân đỏ”: luôn sẵn sàng giúp người khác, gặp khó không bỏ cuộc, ngã rồi đứng dậy.',
        },
        {
          icon: '⚽',
          title: 'Bóng đá đường phố Brazil',
          desc: 'Ngoài giờ code, mình mê những pha bóng đường phố đậm chất Brazil — tự do, sáng tạo và đầy cảm hứng.',
        },
      ],
    },
    skills: {
      kicker: 'Kỹ năng',
      title: 'Những gì mình đang dùng hằng ngày',
      desc: 'Mức độ tự đánh giá dựa trên những gì mình đã tự làm được — từ landing page đến các bài tập Python/C++.',
      items: [
        { name: 'HTML / CSS', level: 90 },
        { name: 'JavaScript', level: 85 },
        { name: 'Python', level: 80 },
        { name: 'C++', level: 72 },
        { name: 'Git & GitHub', level: 76 },
        { name: 'UI / UX cơ bản', level: 68 },
      ],
    },
    quotes: {
      kicker: 'Triết lý',
      title: 'Câu nói mình luôn mang theo',
      items: [
        {
          text: 'Muốn code, bạn phải biết bạn muốn làm gì.',
          author: '— Trần Trung Phong',
        },
        {
          text: 'Đừng quên đi ỉa mà không chùi đít và mang giấy theo…',
          author: '— Bài học “vui” nhưng nhớ đời',
        },
      ],
    },
    contact: {
      codeLabel: 'contact.jsx',
      title: 'Liên hệ với tôi',
      desc: 'Có dự án hay cơ hội hợp tác nào không? Gửi lời nhắn cho mình, mình sẽ phản hồi trong thời gian sớm nhất.',
      nameLabel: 'Họ và tên',
      namePlaceholder: 'Nguyễn Văn A',
      emailLabel: 'E-mail',
      emailPlaceholder: 'ban@example.com',
      messageLabel: 'Nội dung tin nhắn',
      messagePlaceholder: 'Mình muốn trao đổi về...',
      submitIdle: 'Gửi lời nhắn',
      submitSending: 'Đang gửi...',
      submitCooldown: 'Đã gửi lời nhắn',
      formInvalidAlert: 'Vui lòng kiểm tra và điền đầy đủ thông tin hợp lệ.',
      submitSuccessFallback:
        'Đã gửi lời nhắn thành công! Mình sẽ phản hồi trong thời gian sớm nhất.',
      submitErrorFallback:
        'Không thể gửi lời nhắn lúc này. Vui lòng thử lại sau.',
      networkErrorAlert:
        'Lỗi kết nối mạng. Vui lòng kiểm tra đường truyền và thử lại.',
      emailjsMissingConfig:
        'Chưa cấu hình EmailJS. Vui lòng thiết lập các biến môi trường VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID và VITE_EMAILJS_PUBLIC_KEY.',
    },
    footer: {
      madeWith: 'Made with ',
      madeSuffix: ' và rất nhiều dòng code.',
      quickLinksAria: 'Liên kết nhanh',
      emailLink: 'E-mail',
    },
    customizer: {
      dialogAria: 'Bảng điều chỉnh màu sắc',
      title: 'Tùy chỉnh bảng màu',
      hintToggle: 'để ẩn/hiện',
      hintClose: 'để đóng',
      closeAria: 'Đóng bảng chỉnh màu',
      closeTitle: 'Đóng (ESC)',
      autoSaveNote: 'Lưu vĩnh viễn khi nhấn Áp dụng',
      livePreviewLabel: 'Xem trước trực tiếp',
      livePreviewTitle: 'Giao diện mẫu',
      livePreviewAction: 'Nút nhấn',
      applyBtn: 'Áp dụng',
      appliedBtn: 'Đã áp dụng ✓',
      resetBtn: 'Khôi phục mặc định',
      backgroundEffectsLabel: 'Hiệu ứng nền',
      backgroundEffectsHint: 'Ánh sáng, đốm và hạt chuyển động',
      backgroundEffectsOn: 'Bật',
      backgroundEffectsOff: 'Tắt',
      fieldLabels: {
        accent: 'Màu chủ đạo',
        accent2: 'Màu nhấn phụ',
        accent3: 'Màu chuyển sắc',
        accentWarm: 'Màu nhấn ấm',
        bg: 'Màu nền',
        particle: 'Màu hạt nền',
      },
    },
  },
  en: {
    metaTitle: 'Trần Trung Phong — Fullstack Developer',
    nav: {
      brandAria: 'Trần Trung Phong — back to top',
      mainAria: 'Main navigation',
      home: 'Home',
      about: 'About',
      skills: 'Skills',
      quotes: 'Philosophy',
      contact: 'Contact',
      langBtnText: 'EN',
      langBtnAria: 'Switch to Vietnamese (Chuyển sang tiếng Việt)',
      themeToLightAria: 'Switch to light theme',
      themeToDarkAria: 'Switch to dark theme',
      openMenuAria: 'Open customize menu',
      closeMenuAria: 'Close customize menu',
      mobileAria: 'Palette customization menu',
      dockAria: 'Quick bottom navigation',
      customizeColors: 'Customize Palette',
      customizeColorsHint: 'Primary accent, background & live preview',
    },
    hero: {
      badge: 'Learning & open to new projects',
      greetingPrefix: "I'm ",
      rolesAria: 'Current roles',
      roles: [
        'Fullstack Developer',
        'Python / C++ Developer',
        'Brazilian Street Footballer',
        'Red Ranger 🕷️',
        'Aspiring IT Engineer',
      ],
      leadBeforeAge: '13 years old, based in ',
      ageLocation: 'Cam Lâm, Khánh Hòa',
      leadBetween: '. I have been learning to code for about ',
      twoYears: '2 years',
      leadBetween2:
        ' and am on my path to becoming a real IT software developer. Outside of coding, I love ',
      football: 'Brazilian-style street football',
      leadBetween3: ' and embody the spirit of the ',
      redHero: '“Red Ranger”',
      leadAfter: ' — always ready to help and protect everyone around me.',
      statYears: 'Years coding',
      statAge: 'Years old',
      statFocus: 'Career focus',
      ctaSkills: 'View skills',
      ctaContact: 'Contact me',
      avatarAlt: 'Avatar of Trần Trung Phong',
    },
    about: {
      kicker: 'About',
      title: 'A little about me',
      desc: "I'm Trần Trung Phong, 13 years old, living in Cam Lâm, Khánh Hòa. Over the past 2 years I have taught myself to code every single day — because programming lets me turn ideas into real working products.",
      cards: [
        {
          icon: '🎂',
          title: '13 y/o · Cam Lâm',
          desc: 'Born and raised in Cam Lâm, Khánh Hòa. Young in age, but my passion for coding is anything but small.',
        },
        {
          icon: '💻',
          title: '2 years coding',
          desc: 'Self-taught in HTML, CSS, JavaScript, Python, and C++. I enjoy challenging algorithms that take hours to crack.',
        },
        {
          icon: '🎯',
          title: 'IT career goal',
          desc: 'My goal is to become a professional software engineer building products that genuinely help people.',
        },
        {
          icon: '🕷️',
          title: 'Red Ranger spirit',
          desc: 'I admire the Red Ranger mindset: always ready to help others, never quit when things get tough, and get back up.',
        },
        {
          icon: '⚽',
          title: 'Brazilian street football',
          desc: 'Away from the keyboard, I love Brazilian street football — free-flowing, creative, and full of inspiration.',
        },
      ],
    },
    skills: {
      kicker: 'Skills',
      title: 'What I work with every day',
      desc: 'Self-assessed proficiency based on projects I have built myself — from landing pages to Python and C++ challenges.',
      items: [
        { name: 'HTML / CSS', level: 90 },
        { name: 'JavaScript', level: 85 },
        { name: 'Python', level: 80 },
        { name: 'C++', level: 72 },
        { name: 'Git & GitHub', level: 76 },
        { name: 'Basic UI / UX', level: 68 },
      ],
    },
    quotes: {
      kicker: 'Philosophy',
      title: 'Words I carry with me',
      items: [
        {
          text: 'To code, you must first know what you want to build.',
          author: '— Trần Trung Phong',
        },
        {
          text: 'Never forget to wipe and bring toilet paper along…',
          author: '— A funny but unforgettable life lesson',
        },
      ],
    },
    contact: {
      codeLabel: 'contact.jsx',
      title: 'Get in touch',
      desc: 'Have a project or collaboration opportunity in mind? Send me a message and I will get back to you as soon as possible.',
      nameLabel: 'Full name',
      namePlaceholder: 'John Doe',
      emailLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      messageLabel: 'Message',
      messagePlaceholder: 'I would like to discuss...',
      submitIdle: 'Send message',
      submitSending: 'Sending...',
      submitCooldown: 'Message sent',
      formInvalidAlert: 'Please check and complete all required fields.',
      submitSuccessFallback:
        'Message sent successfully! I will reply as soon as possible.',
      submitErrorFallback:
        'Unable to send your message right now. Please try again later.',
      networkErrorAlert:
        'Network error. Please check your connection and try again.',
      emailjsMissingConfig:
        'EmailJS is not configured yet. Please set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY.',
    },
    footer: {
      madeWith: 'Made with ',
      madeSuffix: ' and lots of lines of code.',
      quickLinksAria: 'Quick links',
      emailLink: 'Email',
    },
    customizer: {
      dialogAria: 'Color Customizer panel',
      title: 'Customize Palette',
      hintToggle: 'to toggle',
      hintClose: 'to close',
      closeAria: 'Close color customizer',
      closeTitle: 'Close (ESC)',
      autoSaveNote: 'Saved across reloads when Applied',
      livePreviewLabel: 'Live Preview',
      livePreviewTitle: 'Sample Surface',
      livePreviewAction: 'Accent CTA',
      applyBtn: 'Apply',
      appliedBtn: 'Applied ✓',
      resetBtn: 'Reset to Default',
      backgroundEffectsLabel: 'Background effects',
      backgroundEffectsHint: 'Glow, blobs, and animated particles',
      backgroundEffectsOn: 'On',
      backgroundEffectsOff: 'Off',
      fieldLabels: {
        accent: 'Primary Color',
        accent2: 'Secondary Accent',
        accent3: 'Gradient Purple',
        accentWarm: 'Warm Accent',
        bg: 'Background Color',
        particle: 'Particle Color',
      },
    },
  },
};

export function parseStoredLanguage(raw: string | null): Language {
  return raw === 'en' ? 'en' : 'vi';
}

export function loadStoredLanguage(storage?: Storage): Language {
  try {
    const store = storage ?? window.localStorage;
    return parseStoredLanguage(store.getItem(LANG_STORAGE_KEY));
  } catch {
    return 'vi';
  }
}

export function saveStoredLanguage(lang: Language, storage?: Storage): void {
  try {
    const store = storage ?? window.localStorage;
    store.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Bỏ qua lỗi quyền truy cập storage
  }
}

export function toggleLanguage(current: Language): Language {
  return current === 'vi' ? 'en' : 'vi';
}
