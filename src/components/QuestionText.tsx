import { Fragment } from "react";
import MathText from "@/components/MathText";

export interface ParseHeadingOptions {
  isEnglishSection?: boolean;
}

const COMP_PREFIX_RE =
  /^(?:\*\*\s*)?(?:Comprehension|PASSAGE)(?:\s*\(([^)]*)\))?(?:\s*\*\*)?\s*:?\s*/i;

const CLOZE_INTRO_RE =
  /^(?:In the following (?:passage|question,?\s*a passage has blanks[^.\n]*\.?)\s*(?:some words have been deleted\.?\s*Read the passage carefully and (?:select|choose) the most appropriate option to fill in each blank\.?|(?:Choose|Select) the (?:most appropriate|correct) option for each blank\.?)?|Read the following passage and (?:select|choose) the most appropriate option to fill in (?:the )?blank(?:s| No\.?\s*\(?\d+\)?)?\.?|Complete the following passage by (?:selecting|choosing|filling in)[^.\n]*\.)\s*[:.]?\s*/i;

const RC_INTRO_RE =
  /^(?:Read the following passage(?: carefully)? and answer the questions(?: that follow| based on the passage)?|Read the given passage(?: carefully)? and answer the questions that follow)\s*[:.]?\s*/i;

/**
 * Splits a question stem into an instruction/direction header and the main body
 * (passage, jumbled segments, target sentence, or word).
 */
export function parseQuestionHeading(
  rawText?: string | null,
  options?: ParseHeadingOptions
): { instruction: string | null; mainText: string; isPassageLike?: boolean } {
  if (!rawText) return { instruction: null, mainText: "" };
  const text = rawText
    .replace(/\r\n/g, "\n")
    .replace(/([A-Za-z,;])\n[ \t]*\n([a-z])/g, "$1 $2")
    .trim();

  // Pattern 0: Comprehension / Reading Passage / Cloze intro headers
  if (COMP_PREFIX_RE.test(text)) {
    const compMatch = text.match(COMP_PREFIX_RE)!;
    const tagLabel = compMatch[1] ? `Comprehension (${compMatch[1]})` : "Comprehension";
    let rest = text.slice(compMatch[0].length).trim();
    let directive = tagLabel;

    const clozeM = rest.match(CLOZE_INTRO_RE);
    const rcM = !clozeM ? rest.match(RC_INTRO_RE) : null;
    if (clozeM) {
      const blankMatch = clozeM[0].match(/blank\s*(?:No\.?)?\s*\(?(\d+)\)?/i);
      const after = rest.slice(clozeM[0].length).trim();
      if (blankMatch) {
        const blankNum = blankMatch[1];
        const cleanPassage = after.replace(/^Passage\s*:\s*/i, "").trim();
        directive = `${tagLabel} — Fill in Blank No. (${blankNum})`;
        rest = `blank No. (${blankNum}): Passage: ${cleanPassage}`;
      } else {
        directive = `${tagLabel} — Fill in the blanks`;
        rest = after;
      }
    } else if (rcM) {
      directive = `${tagLabel} — Read the passage and answer`;
      rest = rest.slice(rcM[0].length).trim();
    }

    if (rest) {
      return { instruction: directive, mainText: rest, isPassageLike: true };
    }
  }

  let m = text.match(RC_INTRO_RE);
  if (m && text.slice(m[0].length).trim().length > 0) {
    return {
      instruction: "Read the passage and answer the question",
      mainText: text.slice(m[0].length).trim(),
      isPassageLike: true,
    };
  }

  m = text.match(CLOZE_INTRO_RE);
  if (m && text.slice(m[0].length).trim().length > 0) {
    const rest = text.slice(m[0].length).trim();
    const blankMatch = m[0].match(/blank\s*(?:No\.?)?\s*\(?(\d+)\)?/i);
    if (blankMatch) {
      const blankNum = blankMatch[1];
      const cleanPassage = rest.replace(/^Passage\s*:\s*/i, "").trim();
      return {
        instruction: `Cloze Test — Fill in Blank No. (${blankNum})`,
        mainText: `blank No. (${blankNum}): Passage: ${cleanPassage}`,
        isPassageLike: true,
      };
    }
    return {
      instruction: "Cloze Test — Fill in the blank",
      mainText: rest,
      isPassageLike: true,
    };
  }

  // Pattern 1: "Select the most appropriate synonym/antonym of the word 'XYZ'."
  m = text.match(
    /^(?:Select|Choose) the most appropriate (synonym|antonym) of the (?:given )?word\s*[:.]?\s*["“']?([^"”'.\n]+)["”']?\s*\.?$/i
  );
  if (m) {
    const type = m[1].toLowerCase() === "synonym" ? "Synonym" : "Antonym";
    return {
      instruction: `Select the most appropriate ${type}`,
      mainText: `Word: "${m[2].trim()}"`,
    };
  }

  // Pattern 1b: "Select the most appropriate synonym/antonym of the given word: WORD"
  m = text.match(
    /^(?:Select|Choose) the (?:most appropriate )?(synonym|antonym) of (?:the given word|the word)\s*:(?!\/\/)\s*([\s\S]+)$/i
  );
  if (m && m[2].trim().length > 0) {
    const type = m[1].toLowerCase() === "synonym" ? "Synonym" : "Antonym";
    const body = m[2].trim();
    const isSingleWord = body.split(/\s+/).length <= 3 && !/[.?!]/.test(body);
    return {
      instruction: `Select the most appropriate ${type}`,
      mainText: isSingleWord ? `Word: "${body.replace(/^["“']|["”']$/g, "")}"` : body,
    };
  }

  // Pattern 2: "Select/Choose the most appropriate synonym/antonym of 'XYZ' in the following sentence: ..."
  m = text.match(
    /^(?:Select|Choose) the most appropriate (synonym|antonym) of ([^\n:.]+?)\s*[:.]\s*([\s\S]+)$/i
  );
  if (m && m[3].trim().length > 0) {
    const type = m[1].toLowerCase() === "synonym" ? "Synonym" : "Antonym";
    return {
      instruction: `Select the most appropriate ${type} of ${m[2].trim()}`,
      mainText: m[3].trim(),
    };
  }

  // Pattern 3: Active / Passive Voice
  m = text.match(
    /^(?:(?:Select|Choose) the (?:correct )?(?:active\/passive|passive|active)(?: voice)? form of (?:the given sentence|the following sentence)|(?:Select|Choose) the option that expresses the given sentence in (?:active|passive) voice|Change (?:the following from active to passive|from passive to active|into active\/passive voice)|Convert the (?:sentence provided below|following (?:passive |active )?sentence) from (?:its )?(?:passive|active) voice(?: structure)? to (?:an? )?(?:active|passive) voice(?: structure)?(?:\.\s*Then,\s*select the correct option that maintains tense\s+consistency and proper syntax)?|Read the provided (?:passive|active) voice sentence carefully\.\s*From the multiple-choice options listed below,\s*select the single\s+alternative that represents the grammatically correct and accurate (?:active|passive) voice form of the sentence(?:\.\s*Ensure tense consistency and preserve the original meaning)?)/i
  );
  if (m) {
    const after = text.slice(m[0].length).replace(/^\s*[:.]\s*/, "").trim();
    if (after) {
      return { instruction: "Active / Passive Voice", mainText: after };
    }
  }

  // Pattern 4: Direct / Indirect Narration
  m = text.match(
    /^(?:(?:Select|Choose) the correct (?:direct\/indirect|indirect|direct)(?: speech)? form of (?:the given|the following) sentence|(?:Select|Choose) the (?:option that expresses the given sentence in|correct option for the) (?:Direct|Indirect)(?:\/Indirect|\/Direct)? Speech(?: conversion of the sentence below)?|Select the correct direct\/indirect form|A sentence is provided in (?:direct|indirect) speech\.\s*From the four given options,\s*choose the one that most accurately conveys the sentence in\s*its\s*corresponding (?:indirect|direct) speech|Convert the following sentence from (?:direct|indirect) to (?:indirect|direct) speech\.\s*Select the option that correctly applies tense shift,\s*pronoun change,\s*and maintains grammatical accuracy)/i
  );
  if (m) {
    const after = text.slice(m[0].length).replace(/^\s*[:.]\s*/, "").trim();
    if (after) {
      return { instruction: "Direct / Indirect Narration", mainText: after };
    }
  }

  // Pattern 5: Sentence Improvement / Segment Substitution / Homonym / Bold / Highlighted
  const cleanText = text
    .replace(/If there is no need to substitute it, select ['"]No substitution required['"]\s*[:.]?/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  m = cleanText.match(
    /^(Read the sentence below carefully\.\s*Choose the option \(A\/B\/C\) that best improves the sentence\.\s*If the sentence is already correct, select Option D \(No improvement required\)\.?\s*|(?:Select|Choose) the (?:most appropriate )?option that can substitute(?:\/replace)? the (?:underlined|bracketed) (?:word |phrase |idiom |segment )*(?:correctly and complete the sentence(?: meaningfully)?|in (?:the given|the following) (?:sentence|brackets))\.?\s*|(?:Select|Choose) the word segment that can substitute the bracketed word segment(?: correctly)?(?: and complete the sentence meaningfully)?\.?\s*|Select the option that can be used as a one-word substitute for (?:the given (?:group of words|phrase)|[\w\s-]+)\s*[:.]?\s*|Choose the correct one-word substitute for\s*[:.]?\s*|Select the sentence containing the homonym of the highlighted word\s*[:.]?\s*|Improve the sentence by (?:selecting|choosing) [^.\n:]+[.:]?\s*)/i
  );
  if (m && cleanText.slice(m[0].length).trim().length > 0) {
    const dir = m[0].replace(/[:.\s]+$/, "").trim();
    const rest = cleanText.slice(m[0].length).replace(/^[:.\s]+/, "").trim();
    return { instruction: dir, mainText: rest };
  }

  // Pattern 6: Pure Spelling Question (no sentence body)
  if (/^Select the (?:correctly|INCORRECTLY) spelt word\.?$/i.test(text)) {
    const isIncorrect = /INCORRECTLY/i.test(text);
    return {
      instruction: isIncorrect ? "Select the INCORRECTLY spelt word" : "Select the CORRECTLY spelt word",
      mainText: isIncorrect
        ? "Which of the following words is spelt incorrectly?"
        : "Which of the following words is spelt correctly?",
    };
  }

  // Pattern 7: Idioms and Phrases
  m = text.match(
    /^(?:Select|Choose) the (?:most appropriate )?meaning of (?:the underlined idiom(?: in the given sentence)?|the given idiom|idiom)|^Choose the correct idiom for [^.\n:]+/i
  );
  if (m) {
    const after = text.slice(m[0].length).replace(/^\s*[:.]\s*/, "").trim();
    if (after) {
      return { instruction: m[0].replace(/[:.\s]+$/, "").trim(), mainText: after };
    }
  }

  // Pattern 8: Grammatical / Spelling Error Identification
  m = text.match(
    /^(?:Find the part of the sentence that contains (?:a |an )?(?:grammatical )?error|In the following question,\s*identify the part of the sentence that contains (?:a |an )?(?:grammatical )?error|Spot the error in the following sentence and identify the INCORRECT part|(?:The following sentence has been (?:split|divided) into (?:four |three |two )?(?:parts|segments)(?:,\s*A,\s*B,\s*C)?|Parts of the following sentence have been (?:underlined and )?given as options|Parts of the given sentence have been underlined|Identify the segment in the sentence which contains a grammatical error)(?:\s*\.\s*One of them may contain (?:a |an )?(?:grammatical |spelling )?error)?(?:\s*\.?\s*(?:Identify|Select) the (?:part|segment|option) that contains (?:the |a |an )?(?:grammatical |spelling )?error(?: in the underlined portion)?(?:,? from the given options)?)?(?:\s*\.?\s*If you (?:don[’']t|do not) find any error,\s*mark\s*[‘'"][^’'"]+[’'"]\s*as your answer|(?:\s*\.\s*Select ['"]No error['"] if there is no error))?|(?:Identify and correct|Rectify|Select) [^.\n]*INCORRECTLY spelt word[^.\n]*|The following sentence contains a word with a spelling error\.\s*Rectify the sentence by selecting the correct spelling of the identified word from the given options)/i
  );
  if (m) {
    const after = text.slice(m[0].length).replace(/^\s*[:.]\s*/, "").trim();
    if (after) {
      return { instruction: m[0].replace(/[:.\s]+$/, "").trim(), mainText: after };
    }
  }

  // Pattern 9: Fill in the blank / Homophones / Preposition / Vocabulary
  m = text.match(
    /^(?:(?:Select|Choose) the most appropriate (?:option|homophone|word|preposition|pair) to fill in the blank|Fill in the blank(?:s)? with the (?:most appropriate option|correctly spelt word)|Choose the correctly spelt word that best completes the sentence meaningfully)/i
  );
  if (m) {
    const after = text.slice(m[0].length).replace(/^\s*[:.]\s*/, "").trim();
    if (after) {
      return { instruction: m[0].replace(/[:.\s]+$/, "").trim(), mainText: after };
    }
  }

  // Pattern 10: Cloze Test numbered prompt
  m = text.match(
    /^Read the following passage and select the most appropriate option to fill in blank No\.?\s*\(?(\d+)\)?\s*:\s*(?:Passage\s*:\s*)?([\s\S]+)$/i
  );
  if (m) {
    return {
      instruction: `Cloze Test (Blank No. ${m[1]})`,
      mainText: m[2].trim(),
      isPassageLike: true,
    };
  }

  // Pattern 11: Sentence / Para Jumble Rearrangement (PQRS, S1-S6, 1-6, 1-4)
  m = text.match(
    /^(?:Sentences of a paragraph are given below(?: in jumbled order)?\.(?:\s*While the first and the last sentences \(S1\s+and\s+S6\) are in the correct order,\s*the sentences in between are jumbled up(?:\s*and named P,\s*Q,\s*R,\s*S)?\.?)?(?:\s*(?:Select the option that (?:gives their correct(?: logical)? (?:order|sequence)|arranges the sentences in the correct(?: logical)? (?:order|sequence) to form a meaningful(?: and coherent)? paragraph)\.?|Arrange (?:the sentences|them) in the correct order to form a meaningful(?: and coherent)? paragraph\.?))?|Parts of a sentence are given below in (?:a )?jumbled order[.:]?(?:\s*(?:Select the option that gives their correct(?: logical)? sequence and forms a meaningful sentence|Arrange the parts in the correct order to form a meaningful sentence))?|In the following question,\s*the first and last parts of (?:the|a) sentence (?:\(1\s+and\s+6\) are given|are fixed as S1\s+and\s+S[1-6])\.[^\n]+(?:\s*Choose the correct sequence from (?:the )?given options\.?)?|In this question,\s*five sentence fragments\s*-\s*P,\s*Q,\s*R,\s*S,\s*T\s*-\s*are provided[^\n]+(?:\s*Choose the correct sequence from (?:the )?options provided\.?)?|The following sentence has been divided into four parts \([^)]+\)\.\s*The last part \([^)]+\) is fixed\.\s*Rearrange the remaining parts to form a grammatically correct and meaningful sentence,\s*and choose the correct sequence\.?|Four parts of a sentence are given below in (?:a )?jumbled order[.:]?(?:\s*When arranged correctly,\s*they form a complete and meaningful sentence\.?)?(?:\s*While multiple combinations may appear grammatically correct,\s*choose [^.\n:]+[.:]?)?|There are four jumbled sentences given below[.:]?(?:\s*Your task is to rearrange them into a logically coherent and meaningful paragraph and choose the correct sequence from the given options[.:]?)?|Given below are four jumbled sentences[.:]?(?:\s*Select the option that gives their correct logical sequence[.:]?)?|Rearrange the (?:parts of the sentence|following sentences)(?: in (?:the )?correct order)?(?: to (?:form|make) a (?:complete|coherent|meaningful|logical) (?:sentence|passage|paragraph))?|Which of the given options arranges the following sentences in the most logical sequence to form a meaningful paragraph\??)/i
  );
  if (m) {
    const after = text.slice(m[0].length).replace(/^\s*[:.]\s*/, "").trim();
    if (after) {
      return {
        instruction: "Sentence Rearrangement (Para Jumble)",
        mainText: after,
      };
    }
  }

  // Pattern 11b: SSC Analogy / Related Pair (supports optional Directions: prefix, 2-pair, 3-pair, and multi-sentence rules)
  m = text.match(
    /^(?:Directions?\s*:\s*)?(?:Find the (?:best )?(?:number|option|group of letters|letter-cluster|word|term) that best completes the analogy(?:\s+based on [^.\n]+\.?|\.\s*Use [^.\n]+\.)?|Find the missing (?:number|letter|term|word)|(?:What|Which)[^.\n?]*should come in place of (?:the )?question mark \(\?\) in the following analogy|(?:Select|Choose) the (?:option|word|number|letter-cluster|pair|term|set) (?:that|in which) (?:is related to the (?:first|second|third|fourth|fifth|sixth) [^\n.?!]+|has the same relationship with the (?:first|second|third|fourth|fifth|sixth) [^\n.?!]+|the numbers are related in the same way as[^\n.?!]+)|(?:Select|Choose|Pick) the (?:related|correct) (?:word|letter|number|pair|term|options?) from (?:the )?(?:given )?alternatives?|In (?:the|each of the) following questions?,\s*(?:select|choose) the related (?:word|letter|number|pair|term) from the given alternatives|In (?:the|each of the) following questions?,\s*(?:the (?:first|second) (?:word|group of letters) [^\n]+|two groups of letters are related[^\n]+|a (?:specific|pair of letters|word)[^\n]+)(?:\.\s*(?:Identify|Apply|Determine)[^\n]+)?|Choose the (?:correct option to complete the (?:analogy|series)|best alternative)|Solve)\s*[.:?-]*\s*([\s\S]+)$/i
  );
  if (m && m[1].trim().length > 0 && /::|:\s+:/.test(m[1])) {
    const body = m[1].trim();
    if (!/^(?:is|are|was|were|that|which|and|or|of|to|in)\b/i.test(body)) {
      return {
        instruction: "Analogy / Related Pair",
        mainText: body,
      };
    }
  }

  // Pattern 12: Explicit DIRECTIONS prefix e.g. "DIRECTIONS: ... \n\n"
  const directionsMatch = text.replace(/\r\n/g, "\n").match(/^(?:DIRECTIONS?(?:\s*\([^)]*\))?\s*:\s*)([\s\S]+?)\n\s*\n([\s\S]+)$/i);
  if (directionsMatch) {
    return {
      instruction: directionsMatch[1].trim(),
      mainText: directionsMatch[2].trim(),
    };
  }

  // Generic Pattern A: Colon-separated English/Directive instruction (safe against ratios `A : B`, analogies `A : B :: C : ?`, unbalanced `(NOTE:`, and `Statements:`)
  m = text.match(/^((?:Select|Choose|Identify|Find|In the following|Given below) [^\n!]{10,200}?[a-z]{3}(?<!\bStatements?|\bConclusions?|\bAssertions?|\bReasons?|\bInferences?|\bAssumptions?|\bNOTE|\bNoTE|\bNorE)):(?!\/\/)\s+([\s\S]+)$/i);
  const unbalancedParen = m ? (m[1].match(/\(/g) || []).length > (m[1].match(/\)/g) || []).length : false;
  if (
    m &&
    !unbalancedParen &&
    m[2].trim().length > 0 &&
    !/^\s*(?:[^\n:]{1,45}\s*:\s*[^\n:]{1,45}\s*(?:::|:\s+:)|[A-Za-z0-9]+\s*(?::|=))/.test(m[2]) &&
    !/::|:\s+:/.test(m[2].split("\n")[0])
  ) {
    return {
      instruction: m[1].trim(),
      mainText: m[2].trim(),
    };
  }

  // Generic Pattern B (English section only): Already cleanly separated Directive paragraph `\n\n` Body, OR `. ` split
  if (options?.isEnglishSection) {
    if (text.includes("\n\n")) {
      const [firstPara, ...restParas] = text.split(/\n\s*\n+/);
      const lead = firstPara.replace(/\s*\n\s*/g, " ").trim();
      const tail = restParas.join("\n\n").trim();
      if (
        tail.length > 0 &&
        lead.length >= 12 &&
        lead.length <= 360 &&
        !/^(\*\*\s*)?(?:Comprehension|PASSAGE)\b/i.test(lead) &&
        /^(?:Select|Choose|Identify|Identity|Find|Fill|Improve|Spot|Rearrange|Change|Convert|Substitute|Complete|Some words|The following|The given|The sentence|In the following|In this|In the given|Four parts|Parts of|Sentences of|Given below|A sentence|Read the|Which |What |Give |Out of |Correct |Three of )/i.test(
          lead
        )
      ) {
        return {
          instruction: lead.replace(/[:.\s]+$/, "").trim(),
          mainText: tail,
        };
      }
    }

    const splitM = text.match(
      /^((?:Select|Choose|Identify|Find|Fill|Improve|Spot|Rearrange|In the following|The following sentence|Parts of |Sentences of )[^\n]{12,240}?(?:\.|\?|(?!\b(?:Statements?|Conclusions?|Assertions?|Reasons?|Inferences?|Assumptions?):):))\s*(?:\n+|(?=[A-Z0-9"“'(\[]))([\s\S]+)$/
    );
    if (
      splitM &&
      splitM[2].trim().length > 0 &&
      !/::/.test(splitM[2].split("\n")[0]) &&
      !/\b(?:Statements?|Conclusions?|Assertions?|Reasons?|Inferences?|Assumptions?)\s*:\s*$/i.test(splitM[1])
    ) {
      return {
        instruction: splitM[1].replace(/[:.\s]+$/, "").trim(),
        mainText: splitM[2].trim(),
      };
    }
  }

  return { instruction: null, mainText: text };
}

function extractPassageAndPrompt(
  norm: string,
  isPassageLike?: boolean
): { passageBody: string; questionPrompt: string | null } | null {
  const explicitMatch =
    norm.match(/(?:^|\n)\s*PASSAGE\s*:\s*([\s\S]+?)\n\s*(?:QUESTION|Q)\s*:\s*([\s\S]+)$/i) ||
    norm.match(/^(?:\*\*\s*)?(?:Comprehension(?:\s*\([^)]*\))?(?:\s*\*\*)?\s*:?\s*)?([\s\S]+?)\n+\s*---+\s*\n+([\s\S]+)$/i);
  if (explicitMatch) {
    return {
      passageBody: explicitMatch[1].trim(),
      questionPrompt: explicitMatch[2].trim(),
    };
  }

  // Single-line Cloze Test: "blank No. (211): Passage: ..."
  const inlineCloze = norm.match(
    /(?:^|[\s:])blank\s*No\.?\s*\(?(\d+)\)?\s*[:.]?\s*Passage\s*:\s*([\s\S]+)$/i
  );
  if (inlineCloze) {
    return {
      passageBody: inlineCloze[2].trim(),
      questionPrompt: `Select the most appropriate option to fill in blank No. (${inlineCloze[1]}).`,
    };
  }

  if (isPassageLike) {
    // Handle CGL 2023 glued SubQuestion marker when '---' is absent
    const subQSplit = norm.match(/^([\s\S]+?)\s*\bSubQuestion No\s*:\s*\d+\s+([\s\S]+)$/i);
    if (subQSplit) {
      return {
        passageBody: subQSplit[1].trim(),
        questionPrompt: subQSplit[2].trim(),
      };
    }

    const paragraphs = norm.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean);
    if (paragraphs.length >= 2) {
      const last = paragraphs[paragraphs.length - 1];
      const lead = paragraphs.slice(0, -1).join("\n\n");
      const lastLooksLikePrompt =
        lead.length >= 120 &&
        (last.length <= 280 ||
          /\?\s*$/.test(last) ||
          /^\(\d+\)\s*$/.test(last) ||
          /^(?:Select|Choose|Identify|According|What|Which|Why|How|Who|Where|When|The author|The word|In this context|From the|Based on|In the passage|Fill in|Blank)/i.test(
            last
          ));
      if (lastLooksLikePrompt) {
        return { passageBody: lead, questionPrompt: last };
      }
      return { passageBody: paragraphs.join("\n\n"), questionPrompt: null };
    }
    if (norm.length >= 100) {
      return { passageBody: norm, questionPrompt: null };
    }
  }

  return null;
}

function splitErrorOrJumbleFragments(
  trimmed: string
): Array<{ label: string | null; text: string }> | null {
  // 1. Suffix numbered error segments: "TextA (1)/ TextB (2)/ TextC (3)/ TextD (4)/"
  const suffixNum = trimmed.match(
    /^([\s\S]+?)\s*\(1\)\s*\/\s*([\s\S]+?)\s*\(2\)\s*\/\s*([\s\S]+?)\s*\(3\)\s*\/\s*([\s\S]+?)\s*\(?4\)?\/?\.?\s*$/
  );
  if (suffixNum) {
    return [1, 2, 3, 4].map((n) => ({ label: String(n), text: suffixNum[n].trim() }));
  }

  // 2. Suffix lettered PQRS segments: "PartA (P) / PartB (Q) / PartC (R) / PartD (S)."
  const suffixPqrs = trimmed.match(
    /^([\s\S]+?)\s*\(P\)\s*\/?\s*([\s\S]+?)\s*\(Q\)\s*\/?\s*([\s\S]+?)\s*\(R\)\s*\/?\s*([\s\S]+?)\s*\(S\)\.?\s*$/
  );
  if (suffixPqrs) {
    return ["P", "Q", "R", "S"].map((lbl, i) => ({ label: lbl, text: suffixPqrs[i + 1].trim() }));
  }

  // Never split cloze blanks, Markdown tables, diagrams, underlined spelling passages, or Match-Column grids into statement cards
  if (
    trimmed.includes("|") ||
    trimmed.includes("![") ||
    /_{3,}|\(\d+\)\s*_{2,}/.test(trimmed) ||
    /^\s*(?:\*\*\s*)?(?:PASSAGE|Comprehension)\b/i.test(trimmed) ||
    /(?:^|\n)\s*(?:\*\*\s*)?(?:PASSAGE|Comprehension)\s*:/i.test(trimmed) ||
    /\b(?:some words have been deleted|fill in the blanks? with the help of|select the most appropriate option for each blank|four words are (?:underlined|highlighted|bold|in bold|given in bold)|one word is misspelt)\b/i.test(
      trimmed
    ) ||
    /\b(?:Column\s+[AB]|List[- ]+I|List[- ]+II)\b/i.test(trimmed)
  ) {
    return null;
  }

  // 3. Inline/partially-inline PQRS, A-D, I-IV, and 1..6 markers
  let working = trimmed
    .replace(/(\([^\n)]{1,40})\n([^\n()]{1,40}\))/g, "$1 $2")
    .replace(/\b(S1\s+and)\n(S[1-6])\b/gi, "$1 $2")
    .replace(
      /(^|\n|:[ \t]*)\s*([1-6])\s+([.)])(?=[ \t]*(?:[A-Za-z"“'(\u0900-\u097F]|\d+\s+[A-Za-z]))/g,
      "$1$2$3 "
    );
  const hasNumListSeq =
    /(?:^|[\s:])(?:\(?1\)|1\.?(?:\s*\)|[.)]))(?:[ \t]+[A-Za-z0-9"“'(\u0900-\u097F]|[A-Z"“'(\u0900-\u097F])[\s\S]*?(?:^|\s)(?:\(?2\)|2\.?(?:\s*\)|[.)]))(?:[ \t]+[A-Za-z0-9"“'(\u0900-\u097F]|[A-Z"“'(\u0900-\u097F])/.test(
      working
    );
  const hasLowerParenAbcd =
    !/(?:figures?\s+marked|blanks?\s+labeled)/i.test(working) &&
    /(?:^|[\s:"“\n])\(a\)[ \t]+[A-Za-z0-9"“'\u0900-\u097F][\s\S]*?(?:^|\s|\n)\(b\)[ \t]+[A-Za-z0-9"“'\u0900-\u097F][\s\S]*?(?:^|\s|\n)\(c\)[ \t]+[A-Za-z0-9"“'\u0900-\u097F]/.test(
      working
    );
  const hasAlphaJumbleSeq =
    hasLowerParenAbcd ||
    /(?:^|\s|["“:]|^\s*)(?:O|P|S1)[.:)][ \t]*\S[\s\S]+(?:^|\s)(?:P|Q)[.:)][ \t]*\S[\s\S]+(?:^|\s)(?:Q|R)[.:)][ \t]*\S/.test(
      working
    ) ||
    /(?:^|[\s:"“\n])(?:\(A\)|A[.)])[ \t]*[A-Za-z"“'\u0900-\u097F][\s\S]*?(?:^|\s|\n)(?:\(B\)|B[.)])[ \t]*[A-Za-z"“'\u0900-\u097F][\s\S]*?(?:^|\s|\n)(?:\(C\)|C[.)])[ \t]*[A-Za-z"“'\u0900-\u097F]/.test(
      working
    ) ||
    (/\b(?:Inferences?|Conclusions?|Statements?|Assumptions?|Alternatives?)\s*:/i.test(working) &&
      /(?:^|[\s:])(?:\(A\)|A[.)])[ \t]*[A-Z"“'\u0900-\u097F][\s\S]*?(?:^|\s)(?:\(B\)|B[.)])[ \t]*[A-Z"“'\u0900-\u097F]/.test(working));
  const hasRomanSeq =
    /(?:^|[\s:\n])(?:\(?i\)|[Ii][.)])[ \t]*[A-Za-z"“'(\u0900-\u097F][\s\S]*?(?:^|\s|\n)(?:\(?ii\)|[Ii]{2}[.)])[ \t]*[A-Za-z"“'(\u0900-\u097F]/.test(
      working
    );

  const trailingPromptRe =
    /([.?\"”'’।])[ \t]+(?=(?:Which of the (?:above|following|statements|given|these|options)|How many of the (?:above|following|statements)|From the above statements\s*:?|Choose the correct (?:chronological )?(?:sequence|order|option|statement)|Select the (?:correct|incorrect)|Identify the (?:correct|incorrect)|Arrange them|Sentences of|निम्नलिखित में से कौन|ऊपर दिए गए|उपर्युक्त कथनों)\b)/g;

  const splitInlineOutsideParens = (input: string, splitRe: RegExp): string =>
    input.replace(splitRe, (ws, offset, full) => {
      const markerStart = offset + ws.length;
      const rest = full.slice(markerStart);
      const lineStart = full.lastIndexOf("\n", offset - 1) + 1;
      const beforeOnLine = full.slice(lineStart, offset);
      if (
        !rest.startsWith("(") &&
        /^(?:S[1-6]|[OPQRST]|[ABCD]|i{1,3}|iv|I{1,3}|IV|[1-6])\)/.test(rest)
      ) {
        if (beforeOnLine.lastIndexOf("(") > beforeOnLine.lastIndexOf(")")) {
          return ws;
        }
      }
      const beforeTrimmed = beforeOnLine.trimEnd();
      // Never split honorific/abbreviation initials: "Mr. R. Patel", "Dr. A. Kumar", "No. 1", "Fig. 2"
      if (
        /(?:^|[\s,(])(?:Mr|Mrs|Ms|Dr|Prof|St|Shri|Smt|Sri|Gen|Col|Maj|Capt|Lt|Jr|Sr|Rev|Hon|No|Nos|Fig|Figs|Vol|Art|Sec|Ch|Pt)\.$/i.test(
          beforeTrimmed
        )
      ) {
        return ws;
      }
      // Never split sentence-ending enumerations: "numbered I, II, III and IV.", "named P, Q, R and S.", "fixed as S1 and S5."
      if (
        /(?:^|[\s,(])(?:I|II|III|Ill|IV|V|VI|i|ii|iii|iv|v|P|Q|R|S|T|O|A|B|C|D|S[1-6]|[1-6])\s*,?\s+(?:and|or|&|और|एवं|तथा|या)$/i.test(
          beforeTrimmed
        )
      ) {
        return ws;
      }
      // Never split bare list items separated by commas: "I, II, III." / "P, Q, R,"
      if (/(?:^|[\s,(])(?:I|II|III|Ill|IV|V|P|Q|R|S|T|O|A|B|C|D|S[1-6]|[1-6]),$/i.test(beforeTrimmed)) {
        return ws;
      }
      // Never split structural/proper-name labels: "Part IV.", "Article I.", "World War II.", "Statement I.", "Tier II."
      if (
        /(?:^|[\s,(])(?:Part|Parts|Article|Articles|Section|Sections|Chapter|Chapters|Schedule|Schedules|Rule|Rules|Phase|Stage|Tier|War|Class|Grade|Type|Group|List|Column|Statement|Conclusion|Figure|Appendix|Annex|Annexure|Volume|Block|Level|Set|Case|King|Queen|Pope|Henry|Charles|George|Louis|Edward|Elizabeth|John|Paul|Richard|William|Alexander|Napoleon|World|named|numbered|labelled|labeled|marked|called|titled|designated|as)$/i.test(
          beforeTrimmed
        )
      ) {
        return ws;
      }
      // Never split mid-sentence inline parenthesized cloze blanks: "...more (1) than ever before..."
      if (
        /^\([1-6]\)(?:\s|$)/.test(rest) &&
        !/(?:error|segment|split into|divided into|jumbled|rearrange|order|sequence)/i.test(full) &&
        /[a-zA-Z0-9,]$/.test(beforeTrimmed) &&
        !/[:.;?!।/]$/.test(beforeTrimmed)
      ) {
        return ws;
      }
      return "\n";
    });

  if (hasNumListSeq) {
    working = working.replace(
      /(:|\?)[ \t]*(?=(?:\(?1\)|1[.)])(?:[ \t]+[A-Za-z0-9"“'(\u0900-\u097F]|[A-Z"“'(\u0900-\u097F]))/g,
      "$1\n"
    );
    working = splitInlineOutsideParens(
      working,
      /[ \t]+(?=(?:\([1-6]\)|[1-6][.)])(?:[ \t]+[A-Za-z0-9"“'(\u0900-\u097F]|[A-Z"“'(\u0900-\u097F]))/g
    );
    working = working.replace(/(^|\n)([1-6][.)])(?=[A-Za-z"“'\u0900-\u097F])/g, "$1$2 ");
    working = working.replace(trailingPromptRe, "$1\n");
  }

  if (hasAlphaJumbleSeq) {
    working = working.replace(
      /(^|[\s:])(S[1-6]|[OPQRST]|[ABCD])([.)])(?=[A-Za-z"“'\u0900-\u097F])/g,
      "$1$2$3 "
    );
    working = working.replace(
      /(:)[ \t]*(?=(?:S[1-6]|[OPQRST]|[ABCD])[.:)][ \t]*[A-Za-z"“'\u0900-\u097F])/g,
      "$1\n"
    );
    working = splitInlineOutsideParens(
      working,
      /[ \t]+(?=(?:S[1-6]|[OPQRST])[.:)][ \t]+[A-Za-z"“'\u0900-\u097F])/g
    );
    working = splitInlineOutsideParens(
      working,
      /[ \t]+(?=(?:\([A-Da-d]\)|[ABCD][.)])[ \t]+(?:(?![A-Z]\.)[A-Za-z0-9"“'\u0900-\u097F]))/g
    );
    working = working.replace(trailingPromptRe, "$1\n");
  }

  if (hasRomanSeq) {
    working = working.replace(/(:)[ \t]*(?=(?:\(?[Ii]\)|[Ii][.)])[ \t]*[A-Za-z"“'(\u0900-\u097F])/g, "$1\n");
    working = splitInlineOutsideParens(
      working,
      /[ \t]+(?=(?:\((?:i{1,3}|iv|I{1,3}|IV)\)|(?:i{1,3}|iv|I{1,3}|IV)[.)])[ \t]+[A-Za-z"“'(\u0900-\u097F])/g
    );
    working = working.replace(trailingPromptRe, "$1\n");
  }

  const lines = working.split(/\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;

  const parsedLines = lines.map((line) => {
    const m = line.match(
      /^(?:["“]\s*)?(?:\(([A-Za-z0-9]{1,3})\)\s*[\.\:\-]?|([OPQRST]|S[1-6]|[A-Da-d]|i{1,3}|iv|v|I{1,3}|IV|[1-6])\s*[\.\:\)])\s*(.+)$/
    );
    if (m) {
      return { label: (m[1] || m[2]).toUpperCase(), text: m[3].trim() };
    }
    return { label: null, text: line };
  });

  const badgeCount = parsedLines.filter((p) => p.label !== null).length;
  return badgeCount >= 2 ? parsedLines : null;
}

function parseWebAnalogyParts(raw: string): { prefixNote: string | null; pairs: Array<[string, string]> } | null {
  if (!raw || !raw.includes("::") || /https?:\/\/|\|/.test(raw)) return null;
  const norm = raw.replace(/\r\n/g, "\n").trim();
  const lines = norm.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  const candidateLine = lines[lines.length - 1];
  if (!candidateLine.includes("::") || candidateLine.length > 150) return null;

  const expr = candidateLine.replace(/^\$|\$$/g, "").trim();
  const rawPairs = expr.split("::").map((p) => p.trim()).filter(Boolean);
  if (rawPairs.length < 2 || rawPairs.length > 3) return null;

  const pairs: Array<[string, string]> = [];
  for (const rp of rawPairs) {
    const cols = rp.split(":");
    if (cols.length !== 2) return null;
    const left = cols[0].trim();
    const right = cols[1].trim();
    if (!left || !right || left.length > 42 || right.length > 42) return null;
    pairs.push([left, right]);
  }
  const prefixNote = lines.length > 1 ? lines.slice(0, -1).join("\n\n").trim() : null;
  return { prefixNote: prefixNote || null, pairs };
}

export default function QuestionText({
  text,
  className = "",
  mainTextClassName = "text-gray-900 leading-relaxed font-bold text-sm sm:text-base md:text-lg",
  showInstructionBadge = true,
  isEnglishSection = false,
}: {
  text?: string | null;
  className?: string;
  mainTextClassName?: string;
  showInstructionBadge?: boolean;
  isEnglishSection?: boolean;
}) {
  if (!text) return null;

  const { instruction, mainText, isPassageLike } = parseQuestionHeading(text, { isEnglishSection });
  const wantsBracketHighlight =
    /\b(?:bracketed|word in bold|(?:word|segment|phrase|idiom)?\s*(?:given\s+)?in\s+(?:the\s+)?brackets)\b/i.test(text) && !/<u>/i.test(mainText);

  const enhanceInlineTargets = (value: string) => {
    if (!wantsBracketHighlight) return value;
    return value
      .replace(/\[([^\[\]\n]{2,80})\]/g, "<u>[$1]</u>")
      .replace(/\((?!\d+\)|[A-Da-d]\)|[PQRS]\)|S\d+\))([A-Za-z][^()\n]{1,80})\)/g, "<u>($1)</u>");
  };

  // Helper to format target words e.g. Word: "Hind" -> styled pill
  const renderFormattedMainText = (content: string) => {
    if (!content) return null;
    const norm = enhanceInlineTargets(content.replace(/\r\n/g, "\n").trim());

    // 1. Reading Comprehension / Cloze Passage layout
    const passageData = extractPassageAndPrompt(norm, isPassageLike);
    if (passageData) {
      const { passageBody, questionPrompt } = passageData;
      const paragraphs = passageBody.split(/\n\s*\n+/).filter(Boolean);
      const wordCount = passageBody.split(/\s+/).filter(Boolean).length;
      const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

      return (
        <div className="w-full space-y-3.5 sm:space-y-4">
          <div className="w-full rounded-xl sm:rounded-2xl border border-amber-200/90 bg-gradient-to-b from-amber-50/70 via-amber-50/40 to-amber-50/20 dark:bg-amber-950/20 dark:border-amber-900/50 p-2.5 sm:p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-amber-200/60 pb-2 mb-2.5 text-amber-900 dark:text-amber-300">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">
                <span>📖</span>
                <span>Reading Passage</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold text-amber-800/80 dark:text-amber-400">
                <span>~{wordCount} words</span>
                <span>•</span>
                <span>⏱️ {readMinutes} min read</span>
              </div>
            </div>
            <div className="space-y-2.5 sm:space-y-3 text-slate-800 dark:text-slate-100 text-[13.5px] sm:text-[15px] leading-relaxed font-normal tracking-normal selection:bg-amber-200">
              {paragraphs.map((para, pIdx) => (
                <p key={pIdx} className="leading-relaxed">
                  <MathText text={para.trim()} />
                </p>
              ))}
            </div>
          </div>

          {questionPrompt && (
            <div className="w-full pt-0.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/80 text-[11px] font-black uppercase tracking-wider text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900 mb-1.5">
                <span>❓</span>
                <span>Question</span>
              </div>
              <div className="text-slate-900 dark:text-white font-bold leading-snug">
                <MathText text={questionPrompt} />
              </div>
            </div>
          )}
        </div>
      );
    }

    const trimmed = norm;

    // 2. Visual Analogy Ratio Card (2-pair or 3-pair): [ Term 1 ] : [ Term 2 ]  ::  [ Term 3 ] : [ ? ]
    const analogy = parseWebAnalogyParts(trimmed);
    if (analogy) {
      const chipCls =
        "inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 shadow-2xs";
      const targetCls =
        "inline-flex items-center rounded-lg border border-amber-400 bg-amber-100/90 px-3 py-1 text-sm sm:text-base font-black text-amber-900 shadow-2xs";
      return (
        <div className="space-y-2">
          {analogy.prefixNote && (
            <div className="text-xs sm:text-sm font-normal italic text-slate-600 dark:text-slate-300">
              <MathText text={analogy.prefixNote} />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 px-3 py-3">
            {analogy.pairs.map(([left, right], pIdx) => (
              <Fragment key={pIdx}>
                {pIdx > 0 && (
                  <span className="inline-flex items-center rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-sm font-black text-indigo-700 dark:text-indigo-300">
                    ::
                  </span>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={left === "?" || left === "(?)" ? targetCls : chipCls}>{left}</span>
                  <span className="font-black text-slate-500">:</span>
                  <span className={right === "?" || right === "(?)" ? targetCls : chipCls}>{right}</span>
                </div>
              </Fragment>
            ))}
          </div>
        </div>
      );
    }

    // 3. Target vocabulary word pill: Word: "XYZ"
    const wordMatch = trimmed.match(/^(Word:\s*)(["“'].*?["”'])/i);
    if (wordMatch) {
      const rest = trimmed.slice(wordMatch[0].length);
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-gray-600 font-bold">Word:</span>
          <span className="inline-flex items-center rounded-lg bg-amber-100/90 px-2.5 py-0.5 text-sm sm:text-base font-black text-amber-950 border border-amber-300/80 shadow-2xs">
            {wordMatch[2].replace(/["“']/g, '')}
          </span>
          {rest && <MathText text={rest} />}
        </div>
      );
    }

    // Check if question is bilingual (contains full English sentence followed by Hindi)
    const devanagariRegex = /[\u0900-\u097F]/;
    if (devanagariRegex.test(trimmed)) {
      const firstHi = trimmed.search(devanagariRegex);
      const rawPrefix = trimmed.substring(0, firstHi);
      const prefix = rawPrefix.trim();
      const wordsInPrefix = prefix.split(/\s+/).filter(Boolean).length;

      // Only treat as bilingual if prefix has at least 4 tokens AND contains lowercase English words (so code chains like "P 16 : R 18" don't split on colons)
      if (wordsInPrefix >= 4 && /\b[A-Za-z]*[a-z]{2,}\b/.test(prefix)) {
        let en = "";
        let hi = "";

        // Prefer an explicit blank-line boundary before the Hindi block. This keeps list items
        // and math expressions on the English side instead of dragging them into the Hindi text.
        const lastBlank = rawPrefix.lastIndexOf("\n\n");
        if (lastBlank !== -1) {
          const afterBlank = rawPrefix.substring(lastBlank + 2).trim();
          const looksLikeEnglishTail =
            /[A-Za-z]{3,}/.test(afterBlank) ||
            /[?!.]/.test(afterBlank) ||
            /^[A-Za-z]{1,3}\s*:$/.test(afterBlank);
          if (afterBlank.length <= 40 && !looksLikeEnglishTail) {
            en = trimmed.substring(0, lastBlank).trim();
            hi = trimmed.substring(lastBlank).trim();
          }
        }

        if (!en || !hi) {
          const m = prefix.match(/(\?|\.\s|\.\n|\:\s*)\s*(["'\w\s\d\+\-\=\/\^\{\}\(\)\[\]]{0,60})$/);
          en = prefix;
          hi = trimmed.substring(firstHi).trim();
          if (m && m.index !== undefined) {
            // A colon split is only trustworthy when the Hindi side starts with Devanagari
            // or a short acronym/code. If a full English phrase follows the colon, the colon
            // belongs to the English question (e.g. "... does not satisfy: Sum of digits ...").
            const hiHead = m[1].startsWith(":") ? prefix.substring(m.index + m[1].length).trim() : "";
            const hiHeadWords = hiHead ? hiHead.split(/\s+/).filter(Boolean).length : 0;
            const colonLooksEnglish = hiHeadWords >= 2 && /[a-z]{2,}/.test(hiHead);
            if (!colonLooksEnglish) {
              const punctPos = m.index + m[1].length;
              en = trimmed.substring(0, punctPos).trim();
              hi = trimmed.substring(punctPos).trim();
            }
          }
        }

        if (en && hi) {
          return (
            <div className="space-y-2">
              <div className="text-slate-900 font-bold leading-relaxed break-words">
                <MathText text={en} />
              </div>
              <div className="text-slate-700 font-medium text-sm sm:text-base leading-relaxed pt-1.5 border-t border-slate-100 break-words">
                <MathText text={hi} />
              </div>
            </div>
          );
        }
      }
    }

    // 3. Error segments (1)/(2)/(3)/(4) and Para-jumble P/Q/R/S or 1/2/3/4 cards
    const fragments = splitErrorOrJumbleFragments(trimmed);
    if (fragments) {
      return (
        <div className="space-y-1.5 mt-1">
          {fragments.map((frag, idx) =>
            frag.label ? (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="inline-flex items-center justify-center min-w-[22px] px-1.5 h-5.5 rounded-md bg-indigo-600 text-white text-[11px] font-black shrink-0 shadow-2xs mt-0.5">
                  {frag.label}
                </span>
                <div className="flex-1 text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                  <MathText text={frag.text} />
                </div>
              </div>
            ) : (
              <div key={idx} className="text-gray-900 dark:text-gray-100 font-bold leading-relaxed pb-1">
                <MathText text={frag.text} />
              </div>
            )
          )}
        </div>
      );
    }

    return <MathText text={trimmed} />;
  };

  if (!instruction) {
    return (
      <div className={`break-words ${className}`}>
        {renderFormattedMainText(text)}
      </div>
    );
  }

  return (
    <div className={`space-y-2.5 ${className} break-words`}>
      {showInstructionBadge && (
        instruction.length > 50 ? (
          <div className="rounded-lg bg-blue-50/80 border border-blue-200/90 px-3 py-2 shadow-2xs">
            <div className="flex items-start gap-1.5 text-xs text-blue-900 leading-snug">
              <span className="shrink-0 text-blue-700 font-black text-[11px] uppercase tracking-wider flex items-center gap-1 mt-0.5">
                <span>📌</span> Directions:
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-200">
                {instruction}
              </span>
            </div>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-900 border border-blue-200 shadow-2xs max-w-full">
            <span className="text-blue-600">📌</span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">Directive:</span>
            <span className="text-slate-800">{instruction}</span>
          </div>
        )
      )}
      <div className={`${mainTextClassName} break-words`}>
        {renderFormattedMainText(mainText)}
      </div>
    </div>
  );
}
