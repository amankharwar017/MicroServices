package com.masterservice.repository;

import com.masterservice.entity.QuestionnaireLanguage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionnaireLanguageRepository extends JpaRepository<QuestionnaireLanguage, Long> {

    List<QuestionnaireLanguage> findByQuestionnaire_Id(Long questionnaireId);

    Optional<QuestionnaireLanguage> findByQuestionnaire_IdAndLanguageCode(
            Long questionnaireId, String languageCode);

    boolean existsByQuestionnaire_IdAndLanguageCode(Long questionnaireId, String languageCode);

    Optional<QuestionnaireLanguage> findByQuestionnaire_IdAndDefaultLanguageTrue(Long questionnaireId);
}