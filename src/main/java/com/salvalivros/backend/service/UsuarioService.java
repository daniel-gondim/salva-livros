package com.salvalivros.backend.service;

import com.salvalivros.backend.model.Usuario;
import com.salvalivros.backend.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
public class UsuarioService {

    static final int TAMANHO_MINIMO_SENHA = 8;
    // Limite do BCrypt: o que passa de 72 bytes seria ignorado ou recusado.
    static final int TAMANHO_MAXIMO_SENHA_EM_BYTES = 72;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public Usuario criarUsuario(String login, String senha) {
        if (login == null || login.isBlank()) {
            throw new IllegalArgumentException("O login é obrigatório.");
        }
        if (senha == null || senha.length() < TAMANHO_MINIMO_SENHA) {
            throw new IllegalArgumentException("A senha deve ter pelo menos " + TAMANHO_MINIMO_SENHA + " caracteres.");
        }
        if (senha.getBytes(StandardCharsets.UTF_8).length > TAMANHO_MAXIMO_SENHA_EM_BYTES) {
            throw new IllegalArgumentException("A senha deve ter no máximo " + TAMANHO_MAXIMO_SENHA_EM_BYTES + " bytes.");
        }
        if (usuarioRepository.findByLogin(login).isPresent()) {
            throw new IllegalArgumentException("Já existe um usuário com o login \"" + login + "\".");
        }

        Usuario usuario = new Usuario();
        usuario.setLogin(login);
        usuario.setSenhaHash(passwordEncoder.encode(senha));
        return usuarioRepository.save(usuario);
    }
}
