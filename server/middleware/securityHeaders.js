// A few basic security headers, set without any extra package.
// (For a bigger production app you could use the "helmet" package instead.)
const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); // browser must trust the declared content type
  res.setHeader('X-Frame-Options', 'DENY'); // the API cannot be shown inside an <iframe>
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.removeHeader('X-Powered-By'); // do not advertise "Express"
  next();
};

module.exports = securityHeaders;
