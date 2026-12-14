
package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

// divide question in different section
@Entity
@Table(name = "question_section")
@Getter
@Setter
public class QuestionSection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "questionnaire_id", nullable = false)
    private Questionnaire questionnaire;

    @Column(name = "section_name", nullable = false, length = 150)
    private String sectionName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "display_order")
    private Integer displayOrder;

    @Column(name = "is_active")
    private boolean active = true;
}
