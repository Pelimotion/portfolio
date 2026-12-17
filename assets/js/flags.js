/**
 * Chaves de revisão lidas da URL (uma vez). Não são anunciadas na interface.
 *   ?motion=full     ignora "Reduzir movimento" do sistema (revisão da versão completa)
 *   ?hero=v1|v2|v3|v4 versão do filme do hero (v3 = "Sobre a imagem", recusada; v4 = "Uma linha, todas as telas", em revisão)
 *   ?svc=v1|v2       versão da seção Serviços
 *   ?proc=v1|v2      versão do Processo
 * Valores inválidos caem no padrão de cada chave.
 */
const params = new URLSearchParams(location.search);

const ALLOWED = {
  motion: ['full'],
  hero: ['v1', 'v2', 'v3', 'v4'],
  svc: ['v1', 'v2'],
  proc: ['v1', 'v2'],
};

export const DEFAULTS = { motion: null, hero: 'v2', svc: 'v2', proc: 'v2' };

export function flag(name) {
  const v = params.get(name);
  return ALLOWED[name]?.includes(v) ? v : DEFAULTS[name];
}

export const forceFullMotion = flag('motion') === 'full';
