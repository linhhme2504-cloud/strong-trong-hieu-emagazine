/* Điều hướng bổ sung cho Emagazine.
   Dùng cùng script timeline hiện có; KHÔNG tạo lại timeline hoặc Lightbox. */
document.addEventListener('DOMContentLoaded', () => {
  const article = document.querySelector('.trong-hieu-halftone');
  if (!article || document.querySelector('.reading-tools')) return;

  const timeline = document.querySelector('.reading-timeline');
  const track = timeline?.querySelector('.timeline-track');
  const chapters = Array.from(article.querySelectorAll(':scope > img.tieu-de'));
  const timelineLinks = Array.from(timeline?.querySelectorAll('.timeline-labels a') || []);
  const titles = [
    'Giới thiệu',
    'Ý niệm về hạnh phúc và cuộc sống',
    'Con người và các mối quan hệ',
    'Lý tưởng, nghệ thuật và lịch sử',
    'Góc nhìn về cái chết và sự bao dung'
  ];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => prefersReducedMotion.matches ? 'auto' : 'smooth';

  // Khớp với các ID do script timeline chính sử dụng.
  article.id = 'intro';
  chapters.forEach((img, index) => { img.id ||= `chuong-${index + 1}`; });

  const controls = document.createElement('div');
  controls.className = 'reading-tools';
  controls.setAttribute('aria-label', 'Công cụ điều hướng bài viết');
  controls.innerHTML = `
    <button type="button" class="reading-tools__button reading-tools__menu-toggle"
      aria-expanded="false" aria-controls="reading-chapter-menu" aria-label="Mở mục lục">
      <span aria-hidden="true">☷</span><span class="reading-tools__button-text"> Mục lục</span>
    </button>
    <button type="button" class="reading-tools__button reading-tools__next"
      aria-label="Đến chương tiếp theo">
      <span class="reading-tools__button-text">Chương tiếp </span><span aria-hidden="true">→</span>
    </button>
    <button type="button" class="reading-tools__button reading-tools__top"
      aria-label="Trở về đầu bài" hidden>
      <span aria-hidden="true">↑</span><span class="reading-tools__button-text"> Đầu trang</span>
    </button>
    <div class="reading-tools__panel" id="reading-chapter-menu" hidden>
      <p class="reading-tools__heading">MỤC LỤC · 35 QUESTIONS</p>
      <nav class="reading-tools__chapters" aria-label="Chọn chương">
        ${titles.map((title, index) => `
          <a href="${index === 0 ? '#intro' : `#chuong-${index}`}" data-chapter="${index}">
            <span class="reading-tools__chapter-no">${String(index).padStart(2, '0')}</span>
            <span>${title}</span>
          </a>
        `).join('')}
      </nav>
    </div>
  `;
  document.body.appendChild(controls);

  const toggle = controls.querySelector('.reading-tools__menu-toggle');
  const panel = controls.querySelector('.reading-tools__panel');
  const next = controls.querySelector('.reading-tools__next');
  const topButton = controls.querySelector('.reading-tools__top');
  const menuLinks = Array.from(controls.querySelectorAll('.reading-tools__chapters a'));

  function getMaxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - innerHeight);
  }

  // Giữ cùng cách tính vị trí chương với JS timeline hiện tại:
  // mỗi mốc ở thời điểm tiêu đề vào 20% phía trên màn hình.
  function getPositions() {
    const max = getMaxScroll();
    return [
      0,
      ...chapters.map(img => {
        const top = img.getBoundingClientRect().top + scrollY - innerHeight * 0.2;
        return Math.min(max, Math.max(0, top));
      }),
      max
    ];
  }

  function goTo(y, updateHash) {
    if (updateHash) history.replaceState(null, '', updateHash);
    window.scrollTo({ top: Math.max(0, Math.min(y, getMaxScroll())), behavior: scrollBehavior() });
  }

  function jumpChapter(index) {
    const positions = getPositions();
    const target = index === 0 ? 0 : positions[index];
    goTo(target, index === 0 ? '#intro' : `#chuong-${index}`);
  }

  function currentChapter() {
    const active = timelineLinks.findIndex(link => link.classList.contains('active'));
    if (active >= 0) return Math.min(active, chapters.length);
    const positions = getPositions();
    let index = 0;
    for (let i = 1; i <= chapters.length; i++) {
      if (scrollY >= positions[i] - 2) index = i;
    }
    return index;
  }

  function closeMenu(restoreFocus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Mở mục lục');
    if (restoreFocus) toggle.focus();
  }

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    const open = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Đóng mục lục' : 'Mở mục lục');
    if (open) menuLinks[0]?.focus();
  });

  menuLinks.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    const index = Number(link.dataset.chapter);
    closeMenu();
    jumpChapter(index);
    toggle.focus({ preventScroll: true });
  }));

  // Cả nhãn chương sẵn có trên timeline cũng được cuộn mượt, đúng mốc.
  timelineLinks.forEach((link, index) => link.addEventListener('click', event => {
    if (index > chapters.length) return;
    event.preventDefault();
    jumpChapter(index);
  }));

  next.addEventListener('click', () => {
    const index = currentChapter() + 1;
    if (index <= chapters.length) jumpChapter(index);
  });
  topButton.addEventListener('click', () => jumpChapter(0));

  document.addEventListener('pointerdown', event => {
    if (!controls.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      closeMenu(true);
    }
  });

  // Biến toàn bộ hàng chấm timeline thành thanh tua tới vị trí đọc.
  // Các chấm và cách vẽ hiện tại vẫn giữ nguyên.
  if (track) {
    track.tabIndex = 0;
    track.setAttribute('role', 'slider');
    track.setAttribute('aria-label', 'Chọn vị trí đọc trong bài');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-orientation', 'horizontal');
    track.title = 'Nhấn hoặc kéo để chuyển đến vị trí đọc';

    function seek(percent) {
      const value = Math.max(0, Math.min(100, percent));
      const positions = getPositions();
      const segments = positions.length - 1;
      const sectionValue = value / 100 * segments;
      const i = Math.min(segments - 1, Math.floor(sectionValue));
      const blend = Math.max(0, Math.min(1, sectionValue - i));
      const y = positions[i] + (positions[i + 1] - positions[i]) * blend;
      // Khi kéo, dùng auto để các chấm không chạy trễ con trỏ.
      window.scrollTo({ top: y, behavior: 'auto' });
    }

    function seekFromPointer(event) {
      const rect = track.getBoundingClientRect();
      if (!rect.width) return;
      seek(((event.clientX - rect.left) / rect.width) * 100);
    }

    let dragging = false;
    track.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true;
      track.setPointerCapture?.(event.pointerId);
      seekFromPointer(event);
    });
    track.addEventListener('pointermove', event => {
      if (dragging) seekFromPointer(event);
    });
    const endDrag = () => { dragging = false; };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    track.addEventListener('keydown', event => {
      const current = Math.max(0, Math.min(100,
        parseFloat(timeline?.style.getPropertyValue('--progress')) || 0));
      const steps = {
        ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2,
        PageDown: -20, PageUp: 20
      };
      let target = steps[event.key] === undefined ? null : current + steps[event.key];
      if (event.key === 'Home') target = 0;
      if (event.key === 'End') target = 100;
      if (target === null) return;
      event.preventDefault();
      seek(target);
    });
  }

  let pending = false;
  function updateControls() {
    pending = false;
    const current = currentChapter();
    next.hidden = current >= chapters.length;
    topButton.hidden = scrollY < innerHeight * 0.8;

    menuLinks.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    if (timeline && track) {
      const value = Math.max(0, Math.min(100,
        parseFloat(timeline.style.getPropertyValue('--progress')) || 0));
      track.setAttribute('aria-valuenow', String(Math.round(value)));
      track.setAttribute('aria-valuetext', `Đã đọc khoảng ${Math.round(value)} phần trăm`);
    }
    controls.style.setProperty('--timeline-height', `${timeline?.getBoundingClientRect().height || 125}px`);
  }
  function requestUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateControls);
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('load', requestUpdate);
  requestUpdate();
});
