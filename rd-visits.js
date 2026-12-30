/* RD DAIRY: counts website visits for the Visitors section in the admin page.
   Uses a random code per browser. Sends no name, phone number or address. */
(function () {
  var API = 'https://zfdfsewzcwufhsyhqvnn.supabase.co/functions/v1/visitors';
  if (!/^(www\.)?rddairy\.com$/.test(location.hostname) || navigator.webdriver) return;
  var visitor, source;
  try {
    if (localStorage.getItem('rd_no_count')) return; // your own phones and computers, set when you open admin
    visitor = localStorage.getItem('rd_visitor');
    if (!visitor) {
      visitor = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      localStorage.setItem('rd_visitor', visitor);
    }
    source = sessionStorage.getItem('rd_source');
    if (!source) { source = findSource(); sessionStorage.setItem('rd_source', source); }
  } catch (e) { return; }

  function findSource() {
    var tag = new URLSearchParams(location.search).get('utm_source') || '';
    var host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    var s = (tag || host).toLowerCase();
    if (!s || /rddairy\.com$/.test(s)) return 'Direct';
    var known = [['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['wa.me', 'WhatsApp'], ['facebook', 'Facebook'], ['fb.', 'Facebook'],
      ['google', 'Google'], ['bing', 'Bing'], ['duckduckgo', 'DuckDuckGo'], ['youtube', 'YouTube'], ['justdial', 'Justdial'], ['chatgpt', 'ChatGPT']];
    for (var i = 0; i < known.length; i++) if (s.indexOf(known[i][0]) > -1) return known[i][1];
    return s.slice(0, 40);
  }
  var names = { '': 'Home', 'index': 'Home', 'cow-life-gallery': 'Cow gallery', 'my-orders': 'My orders', 'profile': 'My account', 'auth': 'Login', 'privacy': 'Privacy', 'terms': 'Terms' };
  var file = location.pathname.replace(/^\/|\.html$|\/$/g, '');
  var page = names[file] || file;
  var ua = navigator.userAgent;
  var device = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Phone' : 'Computer';

  function send(kind, label) {
    try {
      fetch(API, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ v: visitor, k: kind, p: page, s: source, d: device, l: label || '' }) }).catch(function () {});
    } catch (e) {}
  }
  send('view');

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/^https:\/\/wa\.me\/\d/.test(h)) send('click', 'WhatsApp');
    else if (/^tel:/.test(h)) send('click', 'Phone call');
    else if (/maps\.app\.goo\.gl/.test(h)) send('click', 'Directions');
    else if (/instagram\.com/.test(h)) send('click', 'Instagram');
    else if (a.id === 'androidDlBtn') send('click', 'Android app');
    else if (a.id === 'iosDlBtn') send('click', 'iOS app');
  }, true);

  // Runs `after` once the page's own function has done its work. The page behaves exactly as before.
  function follow(name, after) {
    var original = window[name];
    if (typeof original !== 'function') return;
    window[name] = function () {
      var args = arguments, out = original.apply(this, args);
      try { after(args, out); } catch (e) {}
      return out;
    };
  }
  follow('addToCart', function (a) { send('cart', a[0]); });
  follow('openMethodModal', function () { send('checkout'); });
  follow('rdSubmit', function (a, out) {
    var act = a[0] && a[0].action;
    if (act !== 'placeOrder' && act !== 'placeSubscription') return;
    Promise.resolve(out).then(function (r) { if (r && r.success) send('order', act === 'placeOrder' ? 'Order' : 'Subscription'); }, function () {});
  });
})();
