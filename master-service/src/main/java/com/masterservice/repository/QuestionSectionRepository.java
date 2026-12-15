package com.masterservice.repository;

import com.masterservice.entity.QuestionSection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionSectionRepository extends JpaRepository<QuestionSection, Long> {
    List<QuestionSection> findByQuestionnaire_IdOrderByDisplayOrderAsc(Long questionnaireId);
}