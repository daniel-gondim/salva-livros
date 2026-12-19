package com.salvalivros.backend.repository;

import com.salvalivros.backend.model.Usuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class UsuarioRepositoryTest {

    @Autowired
    UsuarioRepository usuarioRepository;

    @Autowired
    LivroRepository livroRepository;

    @BeforeEach
    void limpaBanco() {
        // Os livros referenciam usuários, então saem primeiro.
        livroRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    private Usuario criaUsuario(String login) {
        Usuario usuario = new Usuario();
        usuario.setLogin(login);
        usuario.setSenhaHash("hash-qualquer");
        return usuario;
    }

    @Test
    void deveBuscarUsuarioPorLogin() {
        usuarioRepository.save(criaUsuario("maria"));

        assertTrue(usuarioRepository.findByLogin("maria").isPresent());
        assertTrue(usuarioRepository.findByLogin("joao").isEmpty());
    }

    @Test
    void naoDevePermitirLoginRepetido() {
        usuarioRepository.save(criaUsuario("maria"));

        assertThrows(DataIntegrityViolationException.class,
                () -> usuarioRepository.saveAndFlush(criaUsuario("maria")));
    }
}
