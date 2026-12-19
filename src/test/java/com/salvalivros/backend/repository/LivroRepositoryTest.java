package com.salvalivros.backend.repository;

import com.salvalivros.backend.model.Livro;
import com.salvalivros.backend.model.Usuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class LivroRepositoryTest {

    @Autowired
    LivroRepository livroRepository;

    @Autowired
    UsuarioRepository usuarioRepository;

    private Usuario maria;

    @BeforeEach
    void limpaBanco() {
        livroRepository.deleteAll();
        usuarioRepository.deleteAll();
        maria = criaUsuario("maria");
    }

    private Usuario criaUsuario(String login) {
        Usuario usuario = new Usuario();
        usuario.setLogin(login);
        usuario.setSenhaHash("hash-qualquer");
        return usuarioRepository.save(usuario);
    }

    private static final String AUTOR_PADRAO = "Autor";
    private static final String TITULO_PADRAO = "Título Teste";

    private Livro criaLivro() {
        Livro livro = new Livro();
        livro.setAutor(AUTOR_PADRAO);
        livro.setCategoria("Categoria Teste");
        livro.setTitulo(TITULO_PADRAO);
        livro.setEditora("Editora Teste");
        livro.setIsbn(geraIsbnUnico());
        livro.setUsuario(maria);
        return livro;
    }

    private String geraIsbnUnico() {
        return UUID.randomUUID().toString();
    }

    @Test
    void deveSalvarLivro() {
        Livro livro = criaLivro();
        livroRepository.save(livro);
        assertNotNull(livro.getId());
    }

    @Test
    void deveBuscarLivroPorId() {
        Livro livro = criaLivro();
        livroRepository.save(livro);
        Optional<Livro> livroEncontrado = livroRepository.findById(livro.getId());
        assertTrue(livroEncontrado.isPresent());
        assertEquals(TITULO_PADRAO, livroEncontrado.get().getTitulo());
    }

    @Test
    void deveListarTodosOsLivros() {
        livroRepository.deleteAll();
        Livro livro1 = criaLivro();
        Livro livro2 = criaLivro();
        Livro livro3 = criaLivro();
        livroRepository.save(livro1);
        livroRepository.save(livro2);
        livroRepository.save(livro3);
        assertEquals(3, livroRepository.count());
        List<Livro> listaLivros = livroRepository.findAll();
        assertEquals(AUTOR_PADRAO, listaLivros.get(0).getAutor());
        assertEquals("Categoria Teste", listaLivros.get(1).getCategoria());
        assertEquals(TITULO_PADRAO, listaLivros.get(2).getTitulo());
    }

    @Test
    void deveAtualizarLivro() {
        Livro livro = criaLivro();
        livroRepository.save(livro);
        livro.setTitulo("Autor Alterado");
        livroRepository.save(livro);
        Optional<Livro> livroEncontrado = livroRepository.findById(livro.getId());
        assertTrue(livroEncontrado.isPresent());
        assertEquals("Autor Alterado", livroEncontrado.get().getTitulo());
    }

    @Test
    void deveDeletarLivro() {
        Livro livro = criaLivro();
        livroRepository.save(livro);
        livroRepository.delete(livro);
        assertEquals(0, livroRepository.count());
        Optional<Livro> livroEncontrado = livroRepository.findById(livro.getId());
        assertTrue(livroEncontrado.isEmpty());
    }

    @Test
    void deveListarApenasOsLivrosDoUsuario() {
        Usuario joao = criaUsuario("joao");
        Livro livroDeMaria = criaLivro();
        Livro livroDeJoao = criaLivro();
        livroDeJoao.setUsuario(joao);
        livroRepository.save(livroDeMaria);
        livroRepository.save(livroDeJoao);

        List<Livro> livrosDeMaria = livroRepository.findByUsuarioLogin("maria");

        assertEquals(1, livrosDeMaria.size());
        assertEquals(livroDeMaria.getId(), livrosDeMaria.get(0).getId());
    }

    @Test
    void naoDeveBuscarPorIdLivroDeOutroUsuario() {
        Livro livro = livroRepository.save(criaLivro());

        assertTrue(livroRepository.findByIdAndUsuarioLogin(livro.getId(), "maria").isPresent());
        assertTrue(livroRepository.findByIdAndUsuarioLogin(livro.getId(), "joao").isEmpty());
    }

    @Test
    void devePermitirOMesmoIsbnEmUsuariosDiferentes() {
        Usuario joao = criaUsuario("joao");
        Livro livroDeMaria = criaLivro();
        Livro livroDeJoao = criaLivro();
        livroDeJoao.setUsuario(joao);
        livroDeJoao.setIsbn(livroDeMaria.getIsbn());

        livroRepository.save(livroDeMaria);
        livroRepository.save(livroDeJoao);

        assertEquals(2, livroRepository.count());
    }

    @Test
    void naoDevePermitirOMesmoIsbnDuasVezesNoMesmoUsuario() {
        Livro primeiro = criaLivro();
        Livro segundo = criaLivro();
        segundo.setIsbn(primeiro.getIsbn());
        livroRepository.save(primeiro);

        assertThrows(DataIntegrityViolationException.class, () -> livroRepository.saveAndFlush(segundo));
    }
}
