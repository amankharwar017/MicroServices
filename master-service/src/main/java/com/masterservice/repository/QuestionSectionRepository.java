package com.masterservice.repository;

import com.masterservice.entity.QuestionSection;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuestionSectionRepository extends JpaRepository<QuestionSection, Long> {
    List<QuestionSection> findByQuestionnaireIdOrderByDisplayOrderAsc(Long questionnaireId);
}
