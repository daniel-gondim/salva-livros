package com.salvalivros.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.ToString;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Table(name = "usuario")
@Entity
@Data
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String login;

    // Hash BCrypt; a senha em si nunca é guardada.
    @ToString.Exclude
    @Column(nullable = false)
    private String senhaHash;

    @CreationTimestamp
    @Column(nullable = false)
    private LocalDateTime createdAt;
}
