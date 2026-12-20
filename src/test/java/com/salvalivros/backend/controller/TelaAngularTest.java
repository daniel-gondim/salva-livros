package com.salvalivros.backend.controller;

import com.salvalivros.backend.repository.UsuarioRepository;
import com.salvalivros.backend.security.SecurityConfig;
import com.salvalivros.backend.service.UsuarioDetailsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// A tela do Angular é servida pelo próprio backend: quem ainda não entrou precisa conseguir
// carregá-la (senão nunca chegaria ao login), enquanto a API continua fechada.
@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, UsuarioDetailsService.class})
class TelaAngularTest {

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    UsuarioRepository usuarioRepository;

    @Test
    void deveDevolverOIndexHtmlNasRotasDoAngularSemExigirLogin() throws Exception {
        for (String rota : new String[]{"/login", "/catalogo", "/catalogo/novo", "/catalogo/7/editar"}) {
            mockMvc.perform(get(rota))
                    .andExpect(status().isOk())
                    .andExpect(forwardedUrl("/index.html"));
        }
    }

    @Test
    void naoDeveExigirLoginParaArquivosDaTela() throws Exception {
        // Não há arquivo no teste, então o 404 prova que a segurança deixou passar (sem login seria 401).
        mockMvc.perform(get("/main-ABC123.js")).andExpect(status().isNotFound());
    }

    @Test
    void deveContinuarExigindoLoginNaApi() throws Exception {
        mockMvc.perform(get("/livros")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/livros/1")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/auth/eu")).andExpect(status().isUnauthorized());
    }
}
