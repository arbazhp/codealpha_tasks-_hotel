package com.studentgrade;

import java.util.Map;

public class SummaryReport {
    private double average;
    private double highest;
    private double lowest;
    private int totalStudents;
    private Map<String, Long> gradeDistribution;
    private String topStudentName;
    private double topStudentGrade;

    public SummaryReport() {}

    public double getAverage() { return average; }
    public void setAverage(double average) { this.average = average; }

    public double getHighest() { return highest; }
    public void setHighest(double highest) { this.highest = highest; }

    public double getLowest() { return lowest; }
    public void setLowest(double lowest) { this.lowest = lowest; }

    public int getTotalStudents() { return totalStudents; }
    public void setTotalStudents(int totalStudents) { this.totalStudents = totalStudents; }

    public Map<String, Long> getGradeDistribution() { return gradeDistribution; }
    public void setGradeDistribution(Map<String, Long> gradeDistribution) { this.gradeDistribution = gradeDistribution; }

    public String getTopStudentName() { return topStudentName; }
    public void setTopStudentName(String topStudentName) { this.topStudentName = topStudentName; }

    public double getTopStudentGrade() { return topStudentGrade; }
    public void setTopStudentGrade(double topStudentGrade) { this.topStudentGrade = topStudentGrade; }
}
