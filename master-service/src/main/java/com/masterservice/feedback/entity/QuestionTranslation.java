package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(
        name = "question_translation",
        uniqueConstraints = {
                @UniqueConstraint(
                        columnNames = {"question_id", "language_code"}
                )
        }
)
@Getter
@Setter
public class QuestionTranslation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "language_code", nullable = false, length = 10)
    private String languageCode;

    @Column(name = "question_text", nullable = false, columnDefinition = "TEXT")
    private String questionText;

    @Column(name = "helper_text", columnDefinition = "TEXT")
    private String helperText;

    @Column(length = 255)
    private String placeholder;
}