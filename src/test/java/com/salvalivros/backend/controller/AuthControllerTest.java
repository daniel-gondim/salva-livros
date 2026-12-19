package com.salvalivros.backend.controller;

import com.salvalivros.backend.model.Usuario;
import com.salvalivros.backend.repository.UsuarioRepository;
import com.salvalivros.backend.security.SecurityConfig;
import com.salvalivros.backend.service.UsuarioDetailsService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, UsuarioDetailsService.class})
class AuthControllerTest {

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    UsuarioRepository usuarioRepository;

    @BeforeEach
    void criaUsuarioMaria() {
        Usuario maria = new Usuario();
        maria.setLogin("maria");
        maria.setSenhaHash(new BCryptPasswordEncoder().encode("senha-correta"));
        when(usuarioRepository.findByLogin("maria")).thenReturn(Optional.of(maria));
        when(usuarioRepository.findByLogin("inexistente")).thenReturn(Optional.empty());
    }

    private static String corpoLogin(String login, String senha) {
        return "{\"login\": \"" + login + "\", \"senha\": \"" + senha + "\"}";
    }

    @Test
    void deveAutenticarComCredenciaisCorretas() throws Exception {
        mockMvc.perform(post("/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("maria", "senha-correta")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value("maria"));
    }

    @Test
    void deveRetornar401QuandoSenhaIncorreta() throws Exception {
        mockMvc.perform(post("/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("maria", "senha-errada")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveRetornar401QuandoLoginInexistente() throws Exception {
        mockMvc.perform(post("/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("inexistente", "qualquer-senha")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveRetornar400QuandoLoginOuSenhaVazios() throws Exception {
        mockMvc.perform(post("/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("", "")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void deveRecusarLoginSemTokenCsrf() throws Exception {
        mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("maria", "senha-correta")))
                .andExpect(status().isForbidden());
    }

    @Test
    void deveRetornar401EmEuQuandoNaoHouverLogin() throws Exception {
        mockMvc.perform(get("/auth/eu"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveManterOLoginNaSessaoEEncerrarNoLogout() throws Exception {
        MockHttpSession sessao = (MockHttpSession) mockMvc.perform(post("/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoLogin("maria", "senha-correta")))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);

        mockMvc.perform(get("/auth/eu").session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value("maria"));

        mockMvc.perform(post("/auth/logout").with(csrf()).session(sessao))
                .andExpect(status().isOk());

        mockMvc.perform(get("/auth/eu").session(sessao))
                .andExpect(status().isUnauthorized());
    }

    // O Angular lê este cookie para enviar o X-XSRF-TOKEN no login, que é a primeira escrita.
    @Test
    void deveEntregarOCookieCsrfJaNaPrimeiraRespostaMesmoSendo401() throws Exception {
        mockMvc.perform(get("/auth/eu"))
                .andExpect(status().isUnauthorized())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false));
    }
}
