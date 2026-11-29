'use strict';
const menuButton = document.querySelector('.menu-button');
menuButton?.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(expanded));
  menuButton.setAttribute('aria-label', expanded ? '메뉴 닫기' : '메뉴 열기');
  document.getElementById('mainNav').classList.toggle('open', expanded);
});
document.querySelectorAll('#mainNav a').forEach(link => link.addEventListener('click', () => {
  document.getElementById('mainNav').classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', '메뉴 열기');
}));
document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => {
  document.getElementById(button.dataset.open)?.showModal();
}));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
}));
document.getElementById('quickPrintForm')?.addEventListener('submit', event => {
  event.preventDefault();
  const input = document.getElementById('quickStationCode');
  if (/^[0-9]{4}$/.test(input.value.trim())) window.location.assign(`/p/${encodeURIComponent(input.value.trim())}`);
});
const visitors = document.getElementById('visitorsInput');
function updateRevenue() {
  const count = Number(visitors.value);
  const pages = Math.round(count * .2 * 5 * 30);
  document.getElementById('visitorsValue').textContent = `${count}명`;
  document.getElementById('monthlyPages').textContent = pages.toLocaleString('ko-KR');
  document.getElementById('monthlyRevenue').textContent = `${Math.round(pages * 100 * .6).toLocaleString('ko-KR')}원`;
}
if (visitors) { visitors.addEventListener('input', updateRevenue); updateRevenue(); }
document.getElementById('unknownPrinter')?.addEventListener('change', event => {
  const input = document.getElementById('printerModel');
  input.disabled = event.target.checked;
  input.required = !event.target.checked;
});
document.getElementById('partnerForm')?.addEventListener('submit', event => {
  event.preventDefault();
  document.getElementById('partnerStatus').textContent = '도입 상담 신청이 접수되었습니다. 담당자가 확인 후 영업일 기준 1일 이내 연락드리겠습니다.';
});
const signupForm = document.getElementById('signupForm');
if (signupForm) {
  const password = document.getElementById('signupPassword');
  const confirmation = document.getElementById('signupPasswordConfirm');
  const validatePassword = () => confirmation.setCustomValidity(confirmation.value && password.value !== confirmation.value ? '비밀번호가 일치하지 않습니다.' : '');
  password.addEventListener('input', validatePassword);
  confirmation.addEventListener('input', validatePassword);
  signupForm.querySelectorAll('[name="accountType"]').forEach(input => input.addEventListener('change', () => {
    const partner = signupForm.elements.accountType.value === 'partner';
    const fields = document.getElementById('partnerFields');
    fields.hidden = !partner;
    fields.disabled = !partner;
    document.getElementById('btnSubmitSignup').textContent = partner ? '가입 및 단말기 신청 완료 ↗' : '회원가입 완료 ↗';
    document.getElementById('signupStatus').textContent = '';
  }));
  signupForm.addEventListener('submit', event => {
    event.preventDefault();
    document.getElementById('signupStatus').textContent = '파트너 가입 및 도입 신청이 접수되었습니다. 담당자가 확인 후 영업일 기준 1일 이내 안내드리겠습니다.';
  });
}

// Guest Checkout (Non-member PG payment path for B2B plans via PortOne V2 NHN KCP)
const guestCheckoutDialog = document.getElementById('guestCheckoutDialog');
const guestCheckoutForm = document.getElementById('guestCheckoutForm');
let selectedPlan = { id: 'standard', name: 'ezForme B2B 스탠다드 월 구독', amount: 39000 };
let portoneConfig = {
  storeId: 'store-0ae2a999-136b-440a-8ee0-d4c413902674',
  channelKey: 'channel-key-be4f2de2-7730-4dc0-96e4-693532be89d1'
};

async function loadPortOneConfig() {
  try {
    const cfgRes = await fetch('/api/config');
    if (cfgRes.ok) {
      const cfg = await cfgRes.json();
      if (cfg.portoneStoreId) portoneConfig.storeId = cfg.portoneStoreId;
      if (cfg.portoneChannelKey) portoneConfig.channelKey = cfg.portoneChannelKey;
    }
  } catch (e) {
    console.warn('PortOne config fetch fallback:', e);
  }
}
loadPortOneConfig();

function openGuestModal() {
  if (!guestCheckoutDialog) return;
  guestCheckoutDialog.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeGuestModal() {
  if (!guestCheckoutDialog) return;
  guestCheckoutDialog.hidden = true;
  document.body.style.overflow = '';
}

document.querySelectorAll('[data-close-guest]').forEach(btn => {
  btn.addEventListener('click', closeGuestModal);
});

guestCheckoutDialog?.addEventListener('click', event => {
  if (event.target === guestCheckoutDialog) closeGuestModal();
});

document.querySelectorAll('[data-guest-checkout]').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedPlan = {
      id: btn.dataset.planId || 'standard',
      name: btn.dataset.planName || 'ezForme B2B 구독',
      amount: Number(btn.dataset.planAmount || 39000)
    };
    const nameEl = document.getElementById('checkoutPlanName');
    const priceEl = document.getElementById('checkoutPlanPrice');
    const statusEl = document.getElementById('guestCheckoutStatus');
    if (nameEl) nameEl.textContent = selectedPlan.name;
    if (priceEl) priceEl.textContent = `${selectedPlan.amount.toLocaleString('ko-KR')}원`;
    if (statusEl) statusEl.textContent = '';
    openGuestModal();
  });
});

guestCheckoutForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const statusEl = document.getElementById('guestCheckoutStatus');
  const submitBtn = document.getElementById('btnGuestPaySubmit');
  const customerName = document.getElementById('checkoutCustomerName')?.value.trim() || '비회원 고객';
  const customerPhone = (document.getElementById('checkoutCustomerPhone')?.value || '').replace(/[^0-9]/g, '');
  const customerEmail = document.getElementById('checkoutCustomerEmail')?.value.trim() || 'guest@ezforme.kr';

  if (typeof window.PortOne === 'undefined') {
    if (statusEl) statusEl.textContent = '결제 모듈(PortOne SDK)을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.';
    return;
  }

  if (submitBtn) submitBtn.disabled = true;
  if (statusEl) statusEl.textContent = 'NHN KCP 결제창을 호출하는 중입니다...';

  // Hide checkout modal so the PG credit card window is completely unobstructed
  closeGuestModal();

  try {
    await loadPortOneConfig();
    const paymentId = `ezf-b2b-${selectedPlan.id}-${Date.now()}`;
    const origin = window.location.origin;

    const response = await window.PortOne.requestPayment({
      storeId: portoneConfig.storeId,
      channelKey: portoneConfig.channelKey,
      paymentId,
      orderName: selectedPlan.name,
      totalAmount: selectedPlan.amount,
      currency: 'KRW',
      payMethod: 'CARD',
      customer: {
        fullName: customerName,
        email: customerEmail,
        phoneNumber: customerPhone.length >= 10 ? customerPhone : '01012345678'
      },
      redirectUrl: `${origin}/mobile?mode=guest&b2bPaid=1`
    });

    if (response && response.code != null) {
      openGuestModal();
      const errMsg = response.message || '결제가 취소되었거나 완료되지 않았습니다.';
      if (statusEl) statusEl.textContent = errMsg;
      if (response.code !== 'FAILURE_TYPE_PG' && !String(errMsg).includes('취소')) {
        alert(`결제 오류 (${response.code}): ${errMsg}`);
      }
    } else {
      window.location.assign(`${origin}/mobile?mode=guest&b2bPaid=1`);
    }
  } catch (err) {
    openGuestModal();
    if (statusEl) {
      statusEl.textContent = err?.message || '결제창 호출 중 오류가 발생했습니다.';
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});
