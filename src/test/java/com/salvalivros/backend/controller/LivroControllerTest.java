package com.salvalivros.backend.controller;

import com.salvalivros.backend.dto.LivroResponse;
import com.salvalivros.backend.security.SecurityConfig;
import com.salvalivros.backend.service.LivroService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(LivroController.class)
@Import(SecurityConfig.class)
@WithMockUser(username = "maria")
class LivroControllerTest {
    @MockitoBean
    LivroService livroService;
    // Exigido pela SecurityConfig; o controller de livros não autentica ninguém.
    @MockitoBean
    UserDetailsService userDetailsService;
    @Autowired
    MockMvc mockMvc;

    private LivroResponse criaLivroResponse() {
        LivroResponse livroResponse = new LivroResponse();
        livroResponse.setAutor("Machado de Assis");
        livroResponse.setTitulo("Dom Casmurro");
        livroResponse.setCategoria("Romance");
        livroResponse.setEditora("Editora X");
        livroResponse.setIsbn("1234567890");
        return livroResponse;
    }


    @Test
    void deveCriarLivroQuandoDadosValidos() throws Exception {
        LivroResponse livroResponse = criaLivroResponse();

        when(livroService.salvarLivro(any(), eq("maria"))).thenReturn(livroResponse);
        mockMvc.perform(post("/livros").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
                        {
                          "titulo": "Dom Casmurro",
                          "autor": "Machado de Assis",
                          "categoria": "Romance",
                          "editora": "Editora X",
                          "isbn": "1234567890"
                        }"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.titulo").value("Dom Casmurro"));
    }

    @Test
    void deveLancarExcecaoQuandoTituloAusente() throws Exception {
        mockMvc.perform(post("/livros").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
                        {
                          "titulo": "",
                          "autor": "Machado de Assis",
                          "categoria": "Romance",
                          "editora": "Editora X",
                          "isbn": "1234567890"
                        }"""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void deveRetornarLivroQuandoIdForValido() throws Exception {
        LivroResponse livroResponse = criaLivroResponse();

        when(livroService.obterLivroPorId(any(), eq("maria"))).thenReturn(livroResponse);
        mockMvc.perform(get("/livros/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.autor").value("Machado de Assis"));
    }

    @Test
    void deveRetornar404QuandoIdForInexistente() throws Exception {
        when(livroService.obterLivroPorId(any(), eq("maria"))).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrado"));
        mockMvc.perform(get("/livros/1"))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveAtualizarLivroQuandoDadosValidos() throws Exception {
        LivroResponse livroResponse = criaLivroResponse();
        when(livroService.atualizarLivro(any(), any(), eq("maria"))).thenReturn(livroResponse);
        mockMvc.perform(put("/livros/1").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
                        {
                          "titulo": "Dom Casmurro",
                          "autor": "Machado de Assis",
                          "categoria": "Romance",
                          "editora": "Editora X",
                          "isbn": "1234567890"
                        }"""))
                .andExpect(status().isOk());
    }

    @Test
    void deveRetornar404QuandoIdDeLivroAtualizadoInexistente() throws Exception {
        when(livroService.atualizarLivro(any(), any(), eq("maria"))).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrado"));
        mockMvc.perform(put("/livros/1").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
                        {
                          "titulo": "Dom Casmurro",
                          "autor": "Machado de Assis",
                          "categoria": "Romance",
                          "editora": "Editora X",
                          "isbn": "1234567890"
                        }"""))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveDeletarLivroExistente() throws Exception {
        LivroResponse livroResponse = criaLivroResponse();
        when(livroService.deletarLivro(any(), eq("maria"))).thenReturn(livroResponse);
        mockMvc.perform(delete("/livros/1").with(csrf()))
                .andExpect(status().isOk());
    }

    @Test
    void deveRetornar404QuandoLivroInexistente() throws Exception {
        when(livroService.deletarLivro(any(), eq("maria"))).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));
        mockMvc.perform(delete("/livros/1").with(csrf()))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveListarApenasOsLivrosDoUsuarioLogado() throws Exception {
        when(livroService.obterTodasOsLivros("maria")).thenReturn(List.of(criaLivroResponse()));
        mockMvc.perform(get("/livros"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titulo").value("Dom Casmurro"));
        verify(livroService).obterTodasOsLivros("maria");
    }

    @Test
    @WithAnonymousUser
    void deveRetornar401QuandoNaoHouverLogin() throws Exception {
        mockMvc.perform(get("/livros"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/livros/1"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/livros").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/livros/1").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/livros/1").with(csrf()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveRecusarEscritaSemTokenCsrf() throws Exception {
        mockMvc.perform(delete("/livros/1"))
                .andExpect(status().isForbidden());
    }
}
