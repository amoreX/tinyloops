// Vercel Web Analytics leaves out everything after the "?", which would count every film as one
// page. Give each handmade film its own, and all the endless ones a shared one.
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
window.va('beforeSend', function (event) {
  var url = new URL(event.url), id = url.searchParams.get('id');
  if (id) url.pathname = '/film/' + (/^endless-/.test(id) ? 'endless' : id);
  url.search = '';
  return Object.assign({}, event, { url: url.href });
});
