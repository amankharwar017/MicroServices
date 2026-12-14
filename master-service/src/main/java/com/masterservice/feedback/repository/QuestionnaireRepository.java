package com.masterservice.feedback.repository;


import com.masterservice.feedback.entity.Questionnaire;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface QuestionnaireRepository extends JpaRepository<Questionnaire,Long> {

    boolean existsByQuestionnaireCode(String questionnaireCode);

    boolean existsByQuestionnaireCodeAndIdNot(String questionnaireCode, Long id);
}
