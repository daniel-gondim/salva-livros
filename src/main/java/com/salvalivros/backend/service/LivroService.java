package com.salvalivros.backend.service;

import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import com.salvalivros.backend.dto.LivroRequest;
import com.salvalivros.backend.dto.LivroResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;

import com.salvalivros.backend.model.Livro;
import com.salvalivros.backend.model.Usuario;
import com.salvalivros.backend.repository.LivroRepository;
import com.salvalivros.backend.repository.UsuarioRepository;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LivroService {

    @Autowired
    private LivroRepository livroRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    public LivroResponse salvarLivro(LivroRequest livroRequest, String login) {
        Usuario usuario = usuarioRepository.findByLogin(login)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado"));
        Livro livro = new Livro();
        livro.setUsuario(usuario);
        livro.setTitulo(livroRequest.getTitulo());
        livro.setAutor(livroRequest.getAutor());
        livro.setCategoria(livroRequest.getCategoria());
        livro.setEditora(emBrancoViraNulo(livroRequest.getEditora()));
        livro.setIsbn(emBrancoViraNulo(livroRequest.getIsbn()));
        Livro livroSalvo = salvarOuRecusarIsbnDuplicado(livro);
        LivroResponse livroResponse = criaLivroResponse(livroSalvo);
        return livroResponse;
    }

    // Campo opcional em branco significa "não informado": vira null. No ISBN isso também deixa vários
    // livros do mesmo usuário ficarem sem ele; na editora evita misturar "" e null no banco.
    private static String emBrancoViraNulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor;
    }

    private Livro salvarOuRecusarIsbnDuplicado(Livro livro) {
        try {
            return livroRepository.save(livro);
        } catch (DataIntegrityViolationException e) {
            // SQLState 23505 = violação de unicidade. Na tabela livro, a única regra de unicidade
            // além da chave primária é (usuário, ISBN). Checar depois do save também cobre dois
            // pedidos simultâneos com o mesmo ISBN, que uma consulta prévia deixaria passar.
            Throwable causa = NestedExceptionUtils.getMostSpecificCause(e);
            if (causa instanceof SQLException sql && "23505".equals(sql.getSQLState())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um livro com esse ISBN.");
            }
            throw e;
        }
    }

    @NonNull
    private static LivroResponse criaLivroResponse(Livro livroSalvo) {
        LivroResponse livroResponse = new LivroResponse();
        livroResponse.setTitulo(livroSalvo.getTitulo());
        livroResponse.setAutor(livroSalvo.getAutor());
        livroResponse.setCategoria(livroSalvo.getCategoria());
        livroResponse.setEditora(livroSalvo.getEditora());
        livroResponse.setIsbn(livroSalvo.getIsbn());
        livroResponse.setCreatedAt(livroSalvo.getCreatedAt());
        livroResponse.setUpdatedAt(livroSalvo.getUpdatedAt());
        livroResponse.setId(livroSalvo.getId());
        return livroResponse;
    }

    public List<LivroResponse> obterTodasOsLivros(String login) {
        List<Livro> listaLivros = livroRepository.findByUsuarioLogin(login);
        List<LivroResponse> listaResponse = new ArrayList<>();
        for (int i = 0; i < listaLivros.size(); i++) {
            Livro livro = listaLivros.get(i);
            LivroResponse livroResponse = criaLivroResponse(livro);
            listaResponse.add(livroResponse);
        }
        return listaResponse;
    }

    public LivroResponse obterLivroPorId(Long id, String login) {
        Optional<Livro> livroEncontrado = livroRepository.findByIdAndUsuarioLogin(id, login);
        if(livroEncontrado.isPresent()) {
            Livro livro = livroEncontrado.get();
            LivroResponse livroResponse = criaLivroResponse(livro);
            return livroResponse;
        }
        throw  new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrato");
    }

    public LivroResponse deletarLivro(Long id, String login) {
        Optional<Livro> livroEncontrado = livroRepository.findByIdAndUsuarioLogin(id, login);
        if (livroEncontrado.isPresent()) {
            Livro livro = livroEncontrado.get();
            LivroResponse livroResponse = criaLivroResponse(livro);
            livroRepository.delete(livro);
            return livroResponse;
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrado");
    }

    public LivroResponse atualizarLivro(Long id, LivroRequest livroRequest, String login) {
        Optional<Livro> livroEncontrado = livroRepository.findByIdAndUsuarioLogin(id, login);
        if (livroEncontrado.isPresent()) {
            Livro livro = livroEncontrado.get();
            livro.setTitulo(livroRequest.getTitulo());
            livro.setAutor(livroRequest.getAutor());
            livro.setCategoria(livroRequest.getCategoria());
            livro.setEditora(emBrancoViraNulo(livroRequest.getEditora()));
            livro.setIsbn(emBrancoViraNulo(livroRequest.getIsbn()));
            Livro livroAtualizado = salvarOuRecusarIsbnDuplicado(livro);
            return criaLivroResponse(livroAtualizado);
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrado");
    }

}
