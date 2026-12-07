import React from 'react';

import {
  HelpIcon,
  SupportMessageScreen,
} from '@/components/support/support-message-screen';

const HELP_TOPICS = [
  'Hesap',
  'Güvenlik',
  'Antrenman',
  'Program',
  'Uzman',
  'E-posta',
  'Beslenme',
  'Diğer',
] as const;

export default function HelpSupportScreen() {
  return (
    <SupportMessageScreen
      category="help"
      headerTitle="Yardım Alın"
      placeholder="Hangi konuda yardıma ihtiyacınız var? Sorunuzu veya yaşadığınız durumu detaylıca yazın..."
      submitLabel="Gönder"
      subject="Yardım Talebi"
      successToastMessage="Destek talebin başarıyla iletildi"
      topics={HELP_TOPICS}
      accent={{
        main: '#10B981',
        light: '#34D399',
        bg: 'rgba(16, 185, 129, 0.14)',
        border: 'rgba(16, 185, 129, 0.35)',
      }}
      icon={<HelpIcon size={20} color="#34D399" />}
    />
  );
}
