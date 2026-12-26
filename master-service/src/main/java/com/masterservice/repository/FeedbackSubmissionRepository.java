package com.masterservice.repository;

import com.masterservice.entity.FeedbackSubmission;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FeedbackSubmissionRepository extends JpaRepository<FeedbackSubmission, Long> {
    boolean existsByInvitationId(Long invitationId);

    @Query("SELECT s FROM FeedbackSubmission s WHERE " +
           "(:questionnaireId IS NULL OR s.questionnaire.id = :questionnaireId) AND " +
           "(:language IS NULL OR s.selectedLanguage = :language) AND " +
           "(:search IS NULL OR LOWER(s.recipientEmail) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(COALESCE(s.respondentName, '')) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(COALESCE(s.mobileNumber, '')) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(s.questionnaire.questionnaireName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<FeedbackSubmission> searchSubmissions(@Param("questionnaireId") Long questionnaireId,
                                               @Param("language") String language,
                                               @Param("search") String search,
                                               Pageable pageable);
}
