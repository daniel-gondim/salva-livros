package com.salvalivros.backend.service;

import com.salvalivros.backend.model.Usuario;
import com.salvalivros.backend.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    UsuarioRepository usuarioRepository;

    @Spy
    PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @InjectMocks
    UsuarioService usuarioService;

    @Test
    void deveCriarUsuarioGuardandoApenasOHashDaSenha() {
        when(usuarioRepository.findByLogin("maria")).thenReturn(Optional.empty());
        when(usuarioRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));

        Usuario usuario = usuarioService.criarUsuario("maria", "senha-correta");

        assertEquals("maria", usuario.getLogin());
        assertNotEquals("senha-correta", usuario.getSenhaHash());
        assertTrue(passwordEncoder.matches("senha-correta", usuario.getSenhaHash()));
    }

    @Test
    void deveRecusarLoginJaExistente() {
        when(usuarioRepository.findByLogin("maria")).thenReturn(Optional.of(new Usuario()));

        assertThrows(IllegalArgumentException.class, () -> usuarioService.criarUsuario("maria", "senha-correta"));
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void deveRecusarLoginEmBranco() {
        assertThrows(IllegalArgumentException.class, () -> usuarioService.criarUsuario("  ", "senha-correta"));
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void deveRecusarSenhaComMenosDeOitoCaracteres() {
        assertThrows(IllegalArgumentException.class, () -> usuarioService.criarUsuario("maria", "1234567"));
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void deveRecusarSenhaAusente() {
        assertThrows(IllegalArgumentException.class, () -> usuarioService.criarUsuario("maria", null));
    }

    @Test
    void deveRecusarSenhaMaiorQueOLimiteDoBcrypt() {
        assertThrows(IllegalArgumentException.class, () -> usuarioService.criarUsuario("maria", "a".repeat(73)));
        verify(usuarioRepository, never()).save(any());
    }
}
