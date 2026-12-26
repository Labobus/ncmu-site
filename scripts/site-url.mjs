const value = process.env.SITE_URL;
const url = new URL(value || 'http://localhost:4321');
if (value && (url.protocol !== 'https:' || url.href !== url.origin + '/' || url.username || url.password)) {
  throw new Error('SITE_URL должен содержать только HTTPS-адрес сайта без пути, параметров и учётных данных');
}
export const origin = url.origin;
export const indexable = Boolean(value) && process.env.NOINDEX !== '1';
