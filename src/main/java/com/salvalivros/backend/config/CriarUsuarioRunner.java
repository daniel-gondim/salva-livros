package com.salvalivros.backend.config;

import com.salvalivros.backend.service.UsuarioService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * O cadastro é fechado: as contas são criadas por este comando, não pela API. Só roda quando
 * a propriedade criar-usuario é informada; a senha vem da variável de ambiente NOVA_SENHA
 * para não aparecer na linha de comando. Veja o README.
 */
@Component
@ConditionalOnProperty(name = "criar-usuario")
public class CriarUsuarioRunner implements ApplicationRunner {

    @Autowired
    private UsuarioService usuarioService;

    @Value("${criar-usuario}")
    private String login;

    @Value("${NOVA_SENHA:}")
    private String senha;

    @Override
    public void run(ApplicationArguments args) {
        usuarioService.criarUsuario(login, senha);
        System.out.println("Usuário \"" + login + "\" criado.");
    }
}
