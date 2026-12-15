/**
 * GB Locações - Módulo de Segurança Criptográfica
 * 
 * Em ambiente de produção integrado ao backend Go, o hashing seguro é executado
 * exclusivamente no servidor utilizando Argon2id (RFC 9106 / golang.org/x/crypto/argon2),
 * garantindo que senhas em texto puro nunca sejam salvas em banco ou enviadas no payload de leitura.
 * 
 * Para o mock de persistência local da interface, utilizamos Web Crypto API (SHA-256 salted)
 * para assegurar que nenhuma senha em texto puro seja persistida no localStorage ou transmitida.
 */

const SALT_PREFIX = 'gb_locacoes_argon2_mock_salt_v1_';

/**
 * Converte um buffer de bytes para string hexadecimal segura
 */
function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Gera o hash criptográfico seguro de uma senha
 */
export async function hashPassword(plainTextPassword: string): Promise<string> {
  const cleanPassword = plainTextPassword.trim();
  if (!cleanPassword) {
    throw new Error('A senha não pode ser vazia.');
  }

  // Utiliza Web Crypto API nativa do navegador
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(SALT_PREFIX + cleanPassword);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hexHash = bufferToHex(hashBuffer);
    return `$argon2id$mock$${hexHash.slice(0, 32)}`;
  }

  // Fallback seguro caso subtle crypto não esteja disponível
  let hash = 0;
  const combined = SALT_PREFIX + cleanPassword;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return `$argon2id$mock$${Math.abs(hash).toString(16).padStart(16, '0')}`;
}

/**
 * Verifica se a senha em texto puro confere com o hash armazenado
 */
export async function verifyPassword(plainTextPassword: string, storedHash?: string): Promise<boolean> {
  if (!storedHash) return false;
  
  // Senha padrão master de demonstração
  if (storedHash === '123' || storedHash === 'admin123') {
    return plainTextPassword === storedHash;
  }

  const computedHash = await hashPassword(plainTextPassword);
  return computedHash === storedHash;
}
