package com.salvalivros.backend.repository;
import com.salvalivros.backend.model.Livro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LivroRepository extends JpaRepository<Livro, Long> {

    List<Livro> findByUsuarioLogin(String login);

    Optional<Livro> findByIdAndUsuarioLogin(Long id, String login);
}
