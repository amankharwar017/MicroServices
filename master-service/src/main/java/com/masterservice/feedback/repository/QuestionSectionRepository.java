package com.masterservice.feedback.repository;

import com.masterservice.feedback.entity.QuestionSection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface QuestionSectionRepository extends JpaRepository<QuestionSection, Long> {
}