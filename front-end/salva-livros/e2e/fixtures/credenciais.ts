export interface Credenciais {
  login: string;
  senha: string;
}

function variavel(nome: string): string {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(
      `Variável ${nome} não definida. O cadastro é fechado: crie duas contas de teste com o comando ` +
        'criar-usuario (veja o README) e informe E2E_LOGIN, E2E_SENHA, E2E_LOGIN_2 e E2E_SENHA_2.',
    );
  }
  return valor;
}

// Conta usada por quase todos os testes.
export function usuarioDeTeste(): Credenciais {
  return { login: variavel('E2E_LOGIN'), senha: variavel('E2E_SENHA') };
}

// Segunda conta, só para verificar que um usuário não enxerga os livros do outro.
export function outroUsuarioDeTeste(): Credenciais {
  return { login: variavel('E2E_LOGIN_2'), senha: variavel('E2E_SENHA_2') };
}
