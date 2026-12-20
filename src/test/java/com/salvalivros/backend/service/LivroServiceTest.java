package com.salvalivros.backend.service;

import com.salvalivros.backend.dto.LivroRequest;
import com.salvalivros.backend.dto.LivroResponse;
import com.salvalivros.backend.model.Livro;
import com.salvalivros.backend.model.Usuario;
import com.salvalivros.backend.repository.LivroRepository;
import com.salvalivros.backend.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.*;

class LivroServiceTest {

    @Mock
    @ExtendWith(MockitoExtension.class)
    LivroRepository livroRepository;

    @Mock
    UsuarioRepository usuarioRepository;

    @InjectMocks
    LivroService livroService;

    private static final String LOGIN = "maria";

    private static final String AUTOR_PADRAO = "Autor";
    private static final String TITULO_PADRAO = "Título Teste";

    private Livro criaLivro() {
        Livro livro = new Livro();
        livro.setAutor(AUTOR_PADRAO);
        livro.setCategoria("Categoria Teste");
        livro.setTitulo(TITULO_PADRAO);
        livro.setEditora("Editora Teste");
        livro.setIsbn("1234567890123");
        return livro;
    }

    private LivroRequest criaLivroRequest() {
        LivroRequest livroRequest = new LivroRequest();
        livroRequest.setAutor(AUTOR_PADRAO);
        livroRequest.setCategoria("Categoria Teste");
        livroRequest.setTitulo(TITULO_PADRAO);
        livroRequest.setEditora("Editora Teste");
        livroRequest.setIsbn("1234567890123");
        return livroRequest;
    }


    @Test
    void deveCriarLivroQuandoDadosValidos() {
        LivroRequest livroRequest = criaLivroRequest();
        Usuario maria = new Usuario();
        maria.setLogin(LOGIN);
        when(usuarioRepository.findByLogin(LOGIN)).thenReturn(Optional.of(maria));
        // Devolve o que recebeu: a resposta passa a refletir o livro que o service montou.
        when(livroRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));

        LivroResponse livroResponse = livroService.salvarLivro(livroRequest, LOGIN);

        ArgumentCaptor<Livro> livroSalvo = ArgumentCaptor.forClass(Livro.class);
        verify(livroRepository).save(livroSalvo.capture());
        assertEquals(livroRequest.getTitulo(), livroSalvo.getValue().getTitulo());
        assertEquals(livroRequest.getAutor(), livroSalvo.getValue().getAutor());
        assertEquals(livroRequest.getCategoria(), livroSalvo.getValue().getCategoria());
        assertEquals(livroRequest.getEditora(), livroSalvo.getValue().getEditora());
        assertEquals(livroRequest.getIsbn(), livroSalvo.getValue().getIsbn());
        assertSame(maria, livroSalvo.getValue().getUsuario());

        assertEquals(livroRequest.getTitulo(), livroResponse.getTitulo());
        assertEquals(livroRequest.getAutor(), livroResponse.getAutor());
        assertEquals(livroRequest.getCategoria(), livroResponse.getCategoria());
        assertEquals(livroRequest.getEditora(), livroResponse.getEditora());
        assertEquals(livroRequest.getIsbn(), livroResponse.getIsbn());
    }

    @Test
    void deveObterTodosOsLivros() {
        Livro primeiro = criaLivro();
        primeiro.setTitulo("Dom Casmurro");
        primeiro.setIsbn("1111111111111");
        Livro segundo = criaLivro();
        segundo.setTitulo("Memórias Póstumas");
        segundo.setIsbn("2222222222222");
        when(livroRepository.findByUsuarioLogin(LOGIN)).thenReturn(List.of(primeiro, segundo));

        List<LivroResponse> listaLivrosResponse = livroService.obterTodasOsLivros(LOGIN);

        assertEquals(List.of("Dom Casmurro", "Memórias Póstumas"),
                listaLivrosResponse.stream().map(LivroResponse::getTitulo).toList());
        assertEquals(List.of("1111111111111", "2222222222222"),
                listaLivrosResponse.stream().map(LivroResponse::getIsbn).toList());
    }

    @Test
    void deveObterLivroPorIdQuandoExistir() {
        Livro livro = criaLivro();
        when(livroRepository.findByIdAndUsuarioLogin(50L, LOGIN)).thenReturn(Optional.of(livro));

        LivroResponse livroResponse = livroService.obterLivroPorId(50L, LOGIN);

        assertEquals(livro.getTitulo(), livroResponse.getTitulo());
        assertEquals(livro.getAutor(), livroResponse.getAutor());
        assertEquals(livro.getCategoria(), livroResponse.getCategoria());
        assertEquals(livro.getEditora(), livroResponse.getEditora());
        assertEquals(livro.getIsbn(), livroResponse.getIsbn());
    }

    @Test
    void deveLancarExcecaoAoBuscarLivroInexistente() {
        Optional<Livro> livroEncontrado = Optional.empty();
        when(livroRepository.findByIdAndUsuarioLogin(any(), eq(LOGIN))).thenReturn(livroEncontrado);
        assertThrows(ResponseStatusException.class, () -> livroService.obterLivroPorId(50L, LOGIN), "Livro não encontrado");
    }

    @Test
    void deveLancarExcecaoAoDeletarLivroInexistente() {
        Optional<Livro> livroEncontrado = Optional.empty();
        when(livroRepository.findByIdAndUsuarioLogin(any(), eq(LOGIN))).thenReturn(livroEncontrado);
        assertThrows(ResponseStatusException.class, () -> livroService.deletarLivro(50L, LOGIN), "Livro não encontrado");
    }

    @Test
    void deveLancarExcecaoAoAtualizarLivroInexistente() {
        Optional<Livro> livroEncontrado = Optional.empty();
        LivroRequest livroRequest = criaLivroRequest();
        when(livroRepository.findByIdAndUsuarioLogin(any(), eq(LOGIN))).thenReturn(livroEncontrado);
        assertThrows(ResponseStatusException.class, () -> livroService.atualizarLivro(50L, livroRequest, LOGIN), "Livro não encontrado");
    }

    @Test
    void deveDeletarLivroQuandoExistir() {
        Livro livro = criaLivro();
        when(livroRepository.findByIdAndUsuarioLogin(50L, LOGIN)).thenReturn(Optional.of(livro));

        LivroResponse livroResponse = livroService.deletarLivro(50L, LOGIN);

        verify(livroRepository).delete(livro);
        assertEquals(livro.getTitulo(), livroResponse.getTitulo());
        assertEquals(livro.getIsbn(), livroResponse.getIsbn());
    }

    @Test
    void deveAtualizarLivroQuandoExistir() {
        Usuario maria = new Usuario();
        maria.setLogin(LOGIN);
        Livro existente = criaLivro();
        existente.setId(80L);
        existente.setUsuario(maria);
        when(livroRepository.findByIdAndUsuarioLogin(80L, LOGIN)).thenReturn(Optional.of(existente));
        when(livroRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));

        // Todos os valores diferem dos do livro existente.
        LivroRequest novosDados = new LivroRequest();
        novosDados.setTitulo("Memórias Póstumas");
        novosDados.setAutor("Machado de Assis");
        novosDados.setCategoria("Clássico");
        novosDados.setEditora("Editora Nova");
        novosDados.setIsbn("9999999999999");

        LivroResponse livroResponse = livroService.atualizarLivro(80L, novosDados, LOGIN);

        ArgumentCaptor<Livro> livroSalvo = ArgumentCaptor.forClass(Livro.class);
        verify(livroRepository).save(livroSalvo.capture());
        assertEquals(80L, livroSalvo.getValue().getId());
        assertSame(maria, livroSalvo.getValue().getUsuario());
        assertEquals("Memórias Póstumas", livroSalvo.getValue().getTitulo());
        assertEquals("Machado de Assis", livroSalvo.getValue().getAutor());
        assertEquals("Clássico", livroSalvo.getValue().getCategoria());
        assertEquals("Editora Nova", livroSalvo.getValue().getEditora());
        assertEquals("9999999999999", livroSalvo.getValue().getIsbn());

        assertEquals("Memórias Póstumas", livroResponse.getTitulo());
        assertEquals("Machado de Assis", livroResponse.getAutor());
        assertEquals("Clássico", livroResponse.getCategoria());
        assertEquals("Editora Nova", livroResponse.getEditora());
        assertEquals("9999999999999", livroResponse.getIsbn());
    }

    @Test
    void deveLancarExcecaoAoSalvarComUsuarioInexistente() {
        when(usuarioRepository.findByLogin(LOGIN)).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> livroService.salvarLivro(criaLivroRequest(), LOGIN));
        verify(livroRepository, never()).save(any());
    }

    @Test
    void naoDeveEncontrarLivroDeOutroUsuario() {
        // O livro 50 existe, mas pertence a "maria": para "joao" a busca não devolve nada.
        when(livroRepository.findByIdAndUsuarioLogin(50L, "joao")).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> livroService.obterLivroPorId(50L, "joao"));
        assertThrows(ResponseStatusException.class, () -> livroService.deletarLivro(50L, "joao"));
        assertThrows(ResponseStatusException.class, () -> livroService.atualizarLivro(50L, criaLivroRequest(), "joao"));
        verify(livroRepository, never()).delete(any());
        verify(livroRepository, never()).save(any());
    }

    // Como o Hibernate entrega: a violação do banco (com o SQLState) vem como causa.
    private static DataIntegrityViolationException violacao(String sqlState) {
        return new DataIntegrityViolationException("erro de integridade", new SQLException("violação", sqlState));
    }

    private void usuarioMariaExiste() {
        Usuario maria = new Usuario();
        maria.setLogin(LOGIN);
        when(usuarioRepository.findByLogin(LOGIN)).thenReturn(Optional.of(maria));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveGravarIsbnEmBrancoComoNuloAoCriar(String isbnEmBranco) {
        usuarioMariaExiste();
        when(livroRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
        LivroRequest livroRequest = criaLivroRequest();
        livroRequest.setIsbn(isbnEmBranco);

        LivroResponse livroResponse = livroService.salvarLivro(livroRequest, LOGIN);

        ArgumentCaptor<Livro> livroSalvo = ArgumentCaptor.forClass(Livro.class);
        verify(livroRepository).save(livroSalvo.capture());
        assertNull(livroSalvo.getValue().getIsbn());
        assertNull(livroResponse.getIsbn());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveGravarIsbnEmBrancoComoNuloAoAtualizar(String isbnEmBranco) {
        Livro existente = criaLivro();
        when(livroRepository.findByIdAndUsuarioLogin(80L, LOGIN)).thenReturn(Optional.of(existente));
        when(livroRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
        LivroRequest livroRequest = criaLivroRequest();
        livroRequest.setIsbn(isbnEmBranco);

        livroService.atualizarLivro(80L, livroRequest, LOGIN);

        ArgumentCaptor<Livro> livroSalvo = ArgumentCaptor.forClass(Livro.class);
        verify(livroRepository).save(livroSalvo.capture());
        assertNull(livroSalvo.getValue().getIsbn());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveGravarEditoraEmBrancoComoNulaAoCriar(String editoraEmBranco) {
        usuarioMariaExiste();
        when(livroRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
        LivroRequest livroRequest = criaLivroRequest();
        livroRequest.setEditora(editoraEmBranco);

        LivroResponse livroResponse = livroService.salvarLivro(livroRequest, LOGIN);

        ArgumentCaptor<Livro> livroSalvo = ArgumentCaptor.forClass(Livro.class);
        verify(livroRepository).save(livroSalvo.capture());
        assertNull(livroSalvo.getValue().getEditora());
        assertNull(livroResponse.getEditora());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveGravarEditoraEmBrancoComoNulaAoAtualizar(String editoraEmBranco) {
        Livro existente = criaLivro();
        when(livroRepository.findByIdAndUsuarioLogin(80L, LOGIN)).thenReturn(Optional.of(existente));
        when(livroRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
        LivroRequest livroRequest = criaLivroRequest();
        livroRequest.setEditora(editoraEmBranco);

        livroService.atualizarLivro(80L, livroRequest, LOGIN);

        ArgumentCaptor<Livro> livroSalvo = ArgumentCaptor.forClass(Livro.class);
        verify(livroRepository).save(livroSalvo.capture());
        assertNull(livroSalvo.getValue().getEditora());
    }

    @Test
    void deveRecusarIsbnDuplicadoAoCriarComConflito() {
        usuarioMariaExiste();
        when(livroRepository.save(any())).thenThrow(violacao("23505"));

        ResponseStatusException erro = assertThrows(ResponseStatusException.class,
                () -> livroService.salvarLivro(criaLivroRequest(), LOGIN));

        assertEquals(HttpStatus.CONFLICT, erro.getStatusCode());
        assertEquals("Já existe um livro com esse ISBN.", erro.getReason());
    }

    @Test
    void deveRecusarIsbnDuplicadoAoAtualizarComConflito() {
        when(livroRepository.findByIdAndUsuarioLogin(80L, LOGIN)).thenReturn(Optional.of(criaLivro()));
        when(livroRepository.save(any())).thenThrow(violacao("23505"));

        ResponseStatusException erro = assertThrows(ResponseStatusException.class,
                () -> livroService.atualizarLivro(80L, criaLivroRequest(), LOGIN));

        assertEquals(HttpStatus.CONFLICT, erro.getStatusCode());
        assertEquals("Já existe um livro com esse ISBN.", erro.getReason());
    }

    @Test
    void naoDeveTratarOutraViolacaoDeIntegridadeComoIsbnDuplicado() {
        usuarioMariaExiste();
        // 23502 = campo obrigatório nulo: um erro diferente, que não pode virar "ISBN duplicado".
        DataIntegrityViolationException violacaoDeNulo = violacao("23502");
        when(livroRepository.save(any())).thenThrow(violacaoDeNulo);

        DataIntegrityViolationException erro = assertThrows(DataIntegrityViolationException.class,
                () -> livroService.salvarLivro(criaLivroRequest(), LOGIN));

        assertSame(violacaoDeNulo, erro);
    }
}
