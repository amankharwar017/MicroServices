package com.masterservice.repository;

import com.masterservice.entity.OptionTranslation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OptionTranslationRepository extends JpaRepository<OptionTranslation, Long> {

    List<OptionTranslation> findByQuestionOption_Id(Long optionId);

    Optional<OptionTranslation> findByQuestionOption_IdAndLanguageCode(Long optionId, String languageCode);

    boolean existsByQuestionOption_IdAndLanguageCode(Long optionId, String languageCode);
}