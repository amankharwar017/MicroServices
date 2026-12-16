package com.masterservice.repository;

import com.masterservice.entity.QuestionTranslation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionTranslationRepository extends JpaRepository<QuestionTranslation, Long> {

    List<QuestionTranslation> findByQuestion_Id(Long questionId);

    Optional<QuestionTranslation> findByQuestion_IdAndLanguageCode(Long questionId, String languageCode);

    boolean existsByQuestion_IdAndLanguageCode(Long questionId, String languageCode);
}