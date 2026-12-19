package com.masterservice.repository;

import com.masterservice.entity.Questionnaire;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface QuestionnaireRepository extends JpaRepository<Questionnaire, Long> {
    boolean existsByQuestionnaireCode(String questionnaireCode);
    Optional<Questionnaire> findByQuestionnaireCode(String questionnaireCode);
}
