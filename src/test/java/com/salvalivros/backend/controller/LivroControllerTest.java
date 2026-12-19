package com.salvalivros.backend.controller;

import com.salvalivros.backend.dto.LivroRequest;
import com.salvalivros.backend.dto.LivroResponse;
import com.salvalivros.backend.security.SecurityConfig;
import com.salvalivros.backend.service.LivroService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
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

    private LivroResponse criaLivroResponse(Long id, String titulo, String isbn) {
        LivroResponse livroResponse = criaLivroResponse();
        livroResponse.setId(id);
        livroResponse.setTitulo(titulo);
        livroResponse.setIsbn(isbn);
        return livroResponse;
    }

    // O corpo JSON enviado nos testes de criação e atualização.
    private static final String CORPO_JSON = """
            {
              "titulo": "Dom Casmurro",
              "autor": "Machado de Assis",
              "categoria": "Romance",
              "editora": "Editora X",
              "isbn": "1234567890"
            }""";

    private void confereCorpoRecebido(LivroRequest recebido) {
        assertEquals("Dom Casmurro", recebido.getTitulo());
        assertEquals("Machado de Assis", recebido.getAutor());
        assertEquals("Romance", recebido.getCategoria());
        assertEquals("Editora X", recebido.getEditora());
        assertEquals("1234567890", recebido.getIsbn());
    }


    @Test
    void deveCriarLivroQuandoDadosValidos() throws Exception {
        when(livroService.salvarLivro(any(), eq("maria"))).thenReturn(criaLivroResponse());

        mockMvc.perform(post("/livros").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(CORPO_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.titulo").value("Dom Casmurro"))
                .andExpect(jsonPath("$.autor").value("Machado de Assis"))
                .andExpect(jsonPath("$.categoria").value("Romance"))
                .andExpect(jsonPath("$.editora").value("Editora X"))
                .andExpect(jsonPath("$.isbn").value("1234567890"));

        ArgumentCaptor<LivroRequest> recebido = ArgumentCaptor.forClass(LivroRequest.class);
        verify(livroService).salvarLivro(recebido.capture(), eq("maria"));
        confereCorpoRecebido(recebido.getValue());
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
        when(livroService.obterLivroPorId(any(), eq("maria"))).thenReturn(criaLivroResponse());

        mockMvc.perform(get("/livros/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Dom Casmurro"))
                .andExpect(jsonPath("$.autor").value("Machado de Assis"))
                .andExpect(jsonPath("$.categoria").value("Romance"))
                .andExpect(jsonPath("$.editora").value("Editora X"))
                .andExpect(jsonPath("$.isbn").value("1234567890"));

        verify(livroService).obterLivroPorId(1L, "maria");
    }

    @Test
    void deveRetornar404QuandoIdForInexistente() throws Exception {
        when(livroService.obterLivroPorId(any(), eq("maria"))).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrado"));
        mockMvc.perform(get("/livros/1"))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveAtualizarLivroQuandoDadosValidos() throws Exception {
        when(livroService.atualizarLivro(any(), any(), eq("maria"))).thenReturn(criaLivroResponse());

        mockMvc.perform(put("/livros/1").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(CORPO_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Dom Casmurro"))
                .andExpect(jsonPath("$.autor").value("Machado de Assis"))
                .andExpect(jsonPath("$.isbn").value("1234567890"));

        ArgumentCaptor<LivroRequest> recebido = ArgumentCaptor.forClass(LivroRequest.class);
        verify(livroService).atualizarLivro(eq(1L), recebido.capture(), eq("maria"));
        confereCorpoRecebido(recebido.getValue());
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
        when(livroService.deletarLivro(any(), eq("maria"))).thenReturn(criaLivroResponse());

        mockMvc.perform(delete("/livros/1").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Dom Casmurro"))
                .andExpect(jsonPath("$.isbn").value("1234567890"));

        verify(livroService).deletarLivro(1L, "maria");
    }

    @Test
    void deveRetornar404QuandoLivroInexistente() throws Exception {
        when(livroService.deletarLivro(any(), eq("maria"))).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));
        mockMvc.perform(delete("/livros/1").with(csrf()))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveListarApenasOsLivrosDoUsuarioLogado() throws Exception {
        when(livroService.obterTodasOsLivros("maria")).thenReturn(List.of(
                criaLivroResponse(1L, "Dom Casmurro", "1111111111111"),
                criaLivroResponse(2L, "Memórias Póstumas", "2222222222222")));

        mockMvc.perform(get("/livros"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].titulo").value("Dom Casmurro"))
                .andExpect(jsonPath("$[0].isbn").value("1111111111111"))
                .andExpect(jsonPath("$[1].id").value(2))
                .andExpect(jsonPath("$[1].titulo").value("Memórias Póstumas"))
                .andExpect(jsonPath("$[1].isbn").value("2222222222222"));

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

    @Test
    void deveRetornar409AoCriarLivroComIsbnJaExistente() throws Exception {
        when(livroService.salvarLivro(any(), eq("maria")))
                .thenThrow(new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um livro com esse ISBN."));

        mockMvc.perform(post("/livros").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(CORPO_JSON))
                .andExpect(status().isConflict());
    }

    @Test
    void deveRetornar409AoAtualizarLivroParaIsbnJaExistente() throws Exception {
        when(livroService.atualizarLivro(any(), any(), eq("maria")))
                .thenThrow(new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um livro com esse ISBN."));

        mockMvc.perform(put("/livros/1").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(CORPO_JSON))
                .andExpect(status().isConflict());
    }
}
