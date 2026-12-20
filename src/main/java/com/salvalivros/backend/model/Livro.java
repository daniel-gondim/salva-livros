package com.salvalivros.backend.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.ToString;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

// O mesmo ISBN pode existir em usuários diferentes, mas não duas vezes no mesmo usuário.
@Table(name = "livro", uniqueConstraints = @UniqueConstraint(columnNames = {"usuario_id", "isbn"}))
@Entity
@Data
public class Livro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(nullable = false)
    private String titulo;

    @NotNull
    @Column(nullable = false)
    private String autor;

    // Opcional: livro sem editora guarda null.
    private String editora;

    // Opcional: livro sem ISBN guarda null, e o banco não trata nulos como repetidos na regra de unicidade.
    private String isbn;

    @CreationTimestamp
    @Column(nullable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @NotNull
    @Column(nullable = false)
    private String categoria;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;
}
