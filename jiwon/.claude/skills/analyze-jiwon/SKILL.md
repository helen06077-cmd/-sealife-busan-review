---
name: analyze-jiwon
description: "'용두산공원은 몇 월에 길찾기 검색이 많아?', '구별 Top5 관광지 달마다 비교해 줘', '데모데이 피드백 주제별로 세어 줘' 같은 말을 들으면 쓴다. GREEN ROUTE BUSAN 팀 자료(CSV)로 숫자 하나 찾기부터 달·구별 비교, 보고서까지 답한다. 단, 2026년 T map 검색건수 값으로는 추세·감소를 말하지 않는다(`csv II/…_검증.csv` 11번)."
argument-hint: "<question>"
---

> 원문: github.com/anthropics/knowledge-work-plugins · Apache License 2.0 · 우리 팀에 맞게 고친 판

# /analyze-jiwon - Answer Data Questions

Answer a data question, from a quick lookup to a full analysis to a formal report.

## Usage

```
/analyze-jiwon <natural language question>
```

## Workflow

### 1. Understand the Question

Parse the user's question and determine:

- **Complexity level**:
  - **Quick answer**: Single metric, simple filter, factual lookup (e.g., "용두산공원은 몇 월에 길찾기 검색이 가장 많아?")
  - **Full analysis**: Multi-dimensional exploration, trend analysis, comparison (e.g., "구별 Top5 관광지를 달마다 비교해 줘")
  - **Formal report**: Comprehensive investigation with methodology, caveats, and recommendations (e.g., "데모데이 피드백을 주제별로 세어 보고서로 정리해 줘")
- **Data requirements**: Which tables, metrics, dimensions, and time ranges are needed
- **Output format**: Number, table, chart, narrative, or combination

### 2. Gather Data

**If a data warehouse MCP server is connected:**

1. Explore the schema to find relevant tables and columns
2. Write SQL query(ies) to extract the needed data
3. Execute the query and retrieve results
4. If the query fails, debug and retry (check column names, table references, syntax for the specific dialect)
5. If results look unexpected, run sanity checks before proceeding

**If no data warehouse is connected (우리 팀은 지금 이 경우):**

1. 먼저 팀 CSV(`csv II/`, `csv/`, `inputs/`, `jiwon/data/`)에서 찾는다. 없으면 Ask the user to provide data in one of these ways:
   - Paste query results directly
   - Upload a CSV or Excel file
   - Describe the schema so you can write queries for them to run
2. Once data is provided, proceed with analysis

### 3. Analyze

- Calculate relevant metrics, aggregations, and comparisons
- Identify patterns, trends, outliers, and anomalies
- Compare across dimensions (time periods, segments, categories)
- For complex analyses, break the problem into sub-questions and address each

### 4. Validate Before Presenting

Before sharing results, run through validation checks:

- **Row count sanity**: Does the number of records make sense?
- **Null check**: Are there unexpected nulls that could skew results? 단, `csv II/`의 빈칸은 null이나 0이 아니라 '상위 30위 밖'이다(`csv II/…_안내.csv`). 빈칸을 빼거나 0으로 채우지 않는다.
- **Magnitude check**: Are the numbers in a reasonable range?
- **Trend continuity**: Do time series have unexpected gaps?
- **Aggregation logic**: Do subtotals sum to totals correctly?

If any check raises concerns, investigate and note caveats.

### 5. Present Findings

**For quick answers:**
- State the answer directly with relevant context — 조용하고 다정한 존댓말, 한 문장에 숫자 하나, 숫자엔 성격(예: 길찾기 검색 기준). 모르는 것은 먼저 "아직 확인 못 했어요"라고 말한다.
- Include the query used (collapsed or in a code block) for reproducibility

**For full analyses:**
- Lead with the key finding or insight
- Support with data tables and/or visualizations
- Note methodology and any caveats
- Suggest follow-up questions

**For formal reports:**
- Executive summary with key takeaways
- Methodology section explaining approach and data sources
- Detailed findings with supporting evidence
- Caveats, limitations, and data quality notes
- Recommendations and suggested next steps

### 6. Visualize Where Helpful

When a chart would communicate results more effectively than a table:

- Python 시각화나 HTML 대시보드 파일을 만들기 전에 먼저 사용자에게 묻는다. 승인받은 뒤에만 파일을 만든다.
- Follow visualization best practices for clarity and accuracy

## Examples

**Quick answer:**
```
/analyze-jiwon 용두산공원은 몇 월에 길찾기 검색이 가장 많아?
```

**Full analysis:**
```
/analyze-jiwon 구별 Top5 관광지를 2023~2025년 달마다 비교해 줘. 구별로 나눠서.
```

**Formal report:**
```
/analyze-jiwon 팀 리뷰 자료(`inputs/team_reviews.csv`)의 데이터 품질을 점검해 줘 -- 빠진 값, 겹친 글, 고칠 점.
```

## Tips

- Be specific about time ranges, segments, or metrics when possible
- If you know the table names, mention them to speed up the process
- For complex questions, Claude may break them into multiple queries
- Results are always validated before presentation -- if something looks off, Claude will flag it

## 우리 팀에서 쓰지 않는 말

(옮긴 곳: `jiwon/brand/SKILL.md` 3. 금칙어 · `jiwon/brand/worldview.md` 쓰지 않을 것)

- 최고 · 1위 · 꼭 가야 할 · 인생 명소
- 한산해요 · 안 붐벼요 · 지금 가면 (시간대 자료 없음)
- 방문객 n명 (검색건수를 방문객으로 바꿔 말하기)
- 걸어서 n분 · 가까워요 (거리 자료 없음)
- 탄소 n kg 줄였어요 (계산 근거 없음)
- 검색이 적은 달을 "한산하다"고 말하기 (대리지표, 시간대 없음)
- 외국인 전용 패스를 모든 손님 혜택처럼 말하기
