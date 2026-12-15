import React from 'react';
import { UsersModule } from '@/modules/users';

/**
 * SettingsModule foi integralmente substituído pelo módulo moderno de Gestão de Usuários e Acessos,
 * conforme especificação técnica da GB Locações.
 */
export const SettingsModule: React.FC = () => {
  return <UsersModule />;
};

export default SettingsModule;
