package com.salvalivros.backend.repository;

import com.salvalivros.backend.model.Livro;
import com.salvalivros.backend.model.Usuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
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
        Livro salvo = livroRepository.findByIdAndUsuarioLogin(livro.getId(), "maria").orElseThrow();
        assertEquals(TITULO_PADRAO, salvo.getTitulo());
        assertEquals(AUTOR_PADRAO, salvo.getAutor());
        assertEquals("Categoria Teste", salvo.getCategoria());
        assertEquals("Editora Teste", salvo.getEditora());
        assertEquals(livro.getIsbn(), salvo.getIsbn());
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
        Livro livro1 = criaLivro();
        livro1.setTitulo("Livro A");
        Livro livro2 = criaLivro();
        livro2.setTitulo("Livro B");
        Livro livro3 = criaLivro();
        livro3.setTitulo("Livro C");
        livroRepository.save(livro1);
        livroRepository.save(livro2);
        livroRepository.save(livro3);

        List<Livro> listaLivros = livroRepository.findAll();

        assertEquals(3, listaLivros.size());
        // A ordem do findAll não é garantida, então compara os conjuntos.
        assertEquals(Set.of("Livro A", "Livro B", "Livro C"),
                listaLivros.stream().map(Livro::getTitulo).collect(Collectors.toSet()));
        assertEquals(Set.of(livro1.getIsbn(), livro2.getIsbn(), livro3.getIsbn()),
                listaLivros.stream().map(Livro::getIsbn).collect(Collectors.toSet()));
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
        // Cada um enxerga o seu livro, e os dois têm o mesmo ISBN.
        Livro daMaria = livroRepository.findByIdAndUsuarioLogin(livroDeMaria.getId(), "maria").orElseThrow();
        Livro doJoao = livroRepository.findByIdAndUsuarioLogin(livroDeJoao.getId(), "joao").orElseThrow();
        assertEquals(livroDeMaria.getIsbn(), daMaria.getIsbn());
        assertEquals(livroDeMaria.getIsbn(), doJoao.getIsbn());
    }

    @Test
    void naoDevePermitirOMesmoIsbnDuasVezesNoMesmoUsuario() {
        Livro primeiro = criaLivro();
        Livro segundo = criaLivro();
        segundo.setIsbn(primeiro.getIsbn());
        livroRepository.save(primeiro);

        assertThrows(DataIntegrityViolationException.class, () -> livroRepository.saveAndFlush(segundo));
    }

    @Test
    void devePermitirVariosLivrosSemIsbnNoMesmoUsuario() {
        Livro semIsbn1 = criaLivro();
        semIsbn1.setTitulo("Sem ISBN 1");
        semIsbn1.setIsbn(null);
        Livro semIsbn2 = criaLivro();
        semIsbn2.setTitulo("Sem ISBN 2");
        semIsbn2.setIsbn(null);

        livroRepository.save(semIsbn1);
        livroRepository.save(semIsbn2);

        assertEquals(2, livroRepository.count());
        assertNull(livroRepository.findByIdAndUsuarioLogin(semIsbn1.getId(), "maria").orElseThrow().getIsbn());
        assertNull(livroRepository.findByIdAndUsuarioLogin(semIsbn2.getId(), "maria").orElseThrow().getIsbn());
    }

    @Test
    void devePermitirLivroSemEditora() {
        Livro semEditora = criaLivro();
        semEditora.setEditora(null);

        livroRepository.save(semEditora);

        assertNull(livroRepository.findByIdAndUsuarioLogin(semEditora.getId(), "maria").orElseThrow().getEditora());
    }
}
