import Head from 'expo-router/head';
import { AppShell } from '../components/AppShell';
import { PageHeader } from '../components/PageHeader';
import { AudioLibrary } from '../features/audio/AudioLibrary';
import { useTranslation } from '../i18n';

export default function LibraryScreen() {
  const { t } = useTranslation();
  return (
    <AppShell>
      <Head><title>{t('home.pageTitle')}</title></Head>
      <PageHeader
        eyebrow={t('library.eyebrow')}
        title={t('library.title')}
        description={t('library.description')}
      />
      <AudioLibrary />
    </AppShell>
  );
}
