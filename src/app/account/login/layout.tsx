import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Sign In | Infire Inc.',
  description: 'Sign in to your Infire Weekly member account.',
  path: '/account/login',
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
