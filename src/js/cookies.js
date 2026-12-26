const COOKIE_NAME = 'himani_cookie_notice';
const COOKIE_VALUE = 'seen';

function readNoticeCookie() {
  return document.cookie
    .split(';')
    .some((cookie) => cookie.trim() === `${COOKIE_NAME}=${COOKIE_VALUE}`);
}

function cookieAttributes() {
  return `Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
}

function initCookies() {
  const panel = document.querySelector('[data-cookie-panel]');
  const details = document.querySelector('[data-cookie-details]');
  const manage = document.querySelector('[data-cookie-manage]');
  const message = document.querySelector('[data-cookie-message]');
  if (!panel || !details || !manage || !message) return;

  const setDetailsOpen = (open) => {
    details.hidden = !open;
    manage.setAttribute('aria-expanded', String(open));
  };

  const showPanel = (show, showDetails = false) => {
    panel.hidden = !show;
    message.textContent = '';
    setDetailsOpen(show && showDetails);
  };

  showPanel(!readNoticeCookie());

  document.querySelectorAll('[data-cookie-open]').forEach((button) => {
    button.addEventListener('click', () => showPanel(true, true));
  });

  manage.addEventListener('click', () => {
    setDetailsOpen(details.hidden);
  });

  document.querySelector('[data-cookie-accept]')?.addEventListener('click', () => {
    document.cookie = `${COOKIE_NAME}=${COOKIE_VALUE}; ${cookieAttributes()}`;
    if (readNoticeCookie()) {
      showPanel(false);
    } else {
      message.textContent = 'Your browser did not save this choice. Please allow session cookies and try again.';
    }
  });

  document.querySelector('[data-cookie-clear]')?.addEventListener('click', () => {
    document.cookie = `${COOKIE_NAME}=; Max-Age=0; ${cookieAttributes()}`;
    if (!readNoticeCookie()) {
      message.textContent = 'Your saved choice has been cleared. This notice will appear again next time you visit.';
    } else {
      message.textContent = 'Your browser could not clear this choice. Please check your cookie settings.';
    }
  });
}

export { initCookies };
