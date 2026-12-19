import { useEffect, useMemo, useState } from "react";
import EmailLogin from "./EmailLogin";
import { isSupabaseConfigured, supabase } from "./supabase";
import {
  Search,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Info,
  MessageSquare,
  Star,
} from "lucide-react";

// ==========================================
// DEMO PROFESSOR DATA
// ==========================================

// Faculty records load from public/Faculty.json. No fictional reviews are assigned.
const FACULTY_FILE = "faculty.json";

// ==========================================
// DISCIPLINES
// ==========================================

const disciplines = [
  ["BA", "Business Administration"],
  ["ACTG", "Accounting"],
  ["BI", "Biology"],
  ["CH", "Chemistry"],
  ["CS", "Computer Science"],
  ["DSCI", "Data Science"],
  ["EC", "Economics"],
  ["ENG", "English"],
  ["FIN", "Finance"],
  ["HIST", "History"],
  ["MATH", "Mathematics"],
  ["MGMT", "Management"],
  ["MKTG", "Marketing"],
  ["OBA", "Operations and Business Analytics"],
  ["PHYS", "Physics"],
  ["PSY", "Psychology"],
];

// ==========================================
// CLASSROOM ATTRIBUTES
// ==========================================

const attributeGroups = {
  Positive: [
    "Clear explanations",
    "Helpful feedback",
    "Engaging lectures",
    "Accessible outside class",
    "Well organized",
    "Fair grading",
    "Encourages participation",
    "Provides useful examples",
    "Flexible Attendance",
  ],
  Moderate: [
    "Lecture focused",
    "Discussion based",
    "Group projects",
    "Participation matters",
    "Reading heavy",
    "Fast paced",
    "Independent work",
    "Frequent assignments",
    "Frequent Writing",
  ],
  Negative: [
    "Tough grading",
    "Heavy workload",
    "Test focused",
    "Limited feedback",
    "Strict deadlines",
    "Hard to reach",
    "Unclear expectations",
    "Moves through material quickly",
    "Pop-Quizzes",
  ],
};

const devicePolicyOptions = [
  { value: "notebook_only", label: "Notebook only" },
  { value: "device_friendly", label: "Device friendly" },
];

function averageDevicePolicy(reviews) {
  const votes = reviews
    .map((review) => review.device_policy || review.devicePolicy)
    .filter((policy) => devicePolicyOptions.some((option) => option.value === policy));

  if (!votes.length) return null;

  const counts = votes.reduce((result, policy) => {
    result[policy] = (result[policy] || 0) + 1;
    return result;
  }, {});

  const winner = devicePolicyOptions.reduce((best, option) =>
    (counts[option.value] || 0) > (counts[best.value] || 0) ? option : best
  );

  if (counts[winner.value] * 2 <= votes.length) {
    return { label: "Mixed device policy", count: votes.length };
  }

  return {
    value: winner.value,
    label: winner.label,
    count: votes.length,
    percentage: Math.round((counts[winner.value] / votes.length) * 100),
  };
}

// ==========================================
// RATING CALCULATIONS
// ==========================================

function average(reviews, field) {
  const values = reviews
    .map((review) => Number(review[field]))
    .filter(
      (value) =>
        Number.isFinite(value) &&
        value >= 1 &&
        value <= 5
    );

  if (!values.length) return "N/A";

  const total = values.reduce(
    (sum, value) => sum + value,
    0
  );

  return (total / values.length).toFixed(1);
}

const gradePoints = {
  "A+": 4,
  A: 4,
  "A-": 3.7,
  "B+": 3.3,
  B: 3,
  "B-": 2.7,
  "C+": 2.3,
  C: 2,
  "C-": 1.7,
  "D+": 1.3,
  D: 1,
  "D-": 0.7,
  "F+": 0,
  F: 0,
};

const gradeLabels = Object.entries(gradePoints)
  .filter(([grade]) => grade !== "A+")
  .map(([grade, points]) => ({ grade, points }));

function averageGrade(reviews) {
  const points = reviews
    .map((review) => {
      const grade = String(review.grade || "")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, "")
        .replace(/−/g, "-");

      return gradePoints[grade];
    })
    .filter(Number.isFinite);

  if (!points.length) return null;

  const averagePoints =
    points.reduce((total, point) => total + point, 0) / points.length;
  const closestGrade = gradeLabels.reduce((closest, candidate) =>
    Math.abs(candidate.points - averagePoints) <
    Math.abs(closest.points - averagePoints)
      ? candidate
      : closest
  );

  return {
    points: averagePoints.toFixed(2),
    label: closestGrade.grade,
    count: points.length,
  };
}

function topAttributesByGroup(reviews) {
  const counts = {};

  Object.keys(attributeGroups).forEach((group) => {
    counts[group] = {};
  });

  reviews.forEach((review) => {
    (review.attributes || []).forEach((attribute) => {
      const group = Object.entries(attributeGroups).find(([, attributes]) =>
        attributes.includes(attribute)
      )?.[0];

      if (group) {
        counts[group][attribute] = (counts[group][attribute] || 0) + 1;
      }
    });
  });

  return Object.fromEntries(
    Object.entries(counts).map(([group, attributes]) => [
      group,
      Object.entries(attributes)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 3)
        .map(([attribute]) => attribute),
    ])
  );
}

function professorStats(professor, newReviews) {
  const all = [
    ...(professor.reviews || []),
    ...(newReviews[professor.id] || []),
  ];

  return {
    all,
    quality: average(all, "quality"),
    difficulty: average(all, "difficulty"),
    topAttributes: topAttributesByGroup(all),
    devicePolicy: averageDevicePolicy(all),
  };
}

// ==========================================
// RATING BUTTONS
// ==========================================

function RatingButtons({
  name,
  label,
  defaultValue = 5,
}) {
  const [value, setValue] = useState(defaultValue);

  return (
    <fieldset>
      <legend className="mb-2 font-bold text-[#154733]">
        {label}: {value}/5
      </legend>

      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((number) => (
          <label
            key={number}
            className={`cursor-pointer rounded-lg border p-3 text-center ${
              value === number
                ? "bg-[#154733] text-white"
                : "bg-white"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={number}
              checked={value === number}
              onChange={() => setValue(number)}
              className="sr-only"
            />

            {number}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function DevicePolicySwitch({ value, onChange }) {
  return (
    <fieldset>
      <legend className="font-bold text-[#154733]">
        Teaching Style <span className="text-red-600">(required)</span>
      </legend>
      <p className="mb-3 text-sm text-slate-500">
        Choose the device policy that best describes this class.
      </p>
      <div
        role="radiogroup"
        aria-label="Teaching style device policy"
        className="grid grid-cols-2 rounded-xl bg-slate-100 p-1"
      >
        {devicePolicyOptions.map((option) => (
          <label
            key={option.value}
            className={`cursor-pointer rounded-lg px-3 py-3 text-center text-sm font-bold transition-colors ${
              value === option.value
                ? "bg-[#154733] text-white shadow"
                : "text-slate-600 hover:bg-white"
            }`}
          >
            <input
              type="radio"
              name="device_policy"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              required
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function RecommendationForm({ user }) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [lastSubmittedAt, setLastSubmittedAt] = useState(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [loading, setLoading] = useState(Boolean(user));
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const cooldownMs = 2 * 60 * 60 * 1000;

  useEffect(() => {
    let active = true;

    async function loadLastSubmission() {
      if (!user || !supabase) {
        setLoading(false);
        setLastSubmittedAt(null);
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from("recommendations")
        .select("created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Could not load recommendation cooldown:", error.message);
        setStatus("Recommendation storage needs to be set up in Supabase before you can submit.");
      } else {
        setLastSubmittedAt(data?.created_at || null);
      }

      setLoading(false);
    }

    loadLastSubmission();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    function updateCooldown() {
      if (!lastSubmittedAt) {
        setRemainingMs(0);
        return;
      }

      setRemainingMs(Math.max(0, new Date(lastSubmittedAt).getTime() + cooldownMs - Date.now()));
    }

    updateCooldown();
    const timer = window.setInterval(updateCooldown, 1000);
    return () => window.clearInterval(timer);
  }, [lastSubmittedAt, cooldownMs]);

  async function submitRecommendation(event) {
    event.preventDefault();
    setStatus("");

    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();
    if (!cleanSubject || cleanSubject.length > 50 || !cleanMessage || cleanMessage.length > 200) {
      setStatus("Add a subject (up to 50 characters) and recommendation (up to 200 characters).");
      return;
    }

    if (remainingMs > 0) {
      setStatus("You can submit another recommendation when the two-hour cooldown ends.");
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase
      .from("recommendations")
      .insert({
        user_id: user.id,
        subject: cleanSubject,
        message: cleanMessage,
      })
      .select("created_at")
      .single();
    setSubmitting(false);

    if (error) {
      console.error("Could not save recommendation:", error.message);
      if (error.code === "23514" || error.message.includes("recommendation_cooldown")) {
        setStatus("One recommendation every two hours, please. Your cooldown is still active.");
      } else {
        setStatus("Could not save this recommendation. Make sure the Supabase recommendation migration has been run.");
      }
      return;
    }

    setLastSubmittedAt(data.created_at);
    setSubject("");
    setMessage("");
    setStatus("Recommendation sent privately to the Duck Ratings admins. Thanks!");
  }

  const hours = Math.floor(remainingMs / (60 * 60 * 1000));
  const minutes = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((remainingMs % (60 * 1000)) / 1000);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-2 text-[#5F8E3E]">
        <MessageSquare size={18} />
        <b>PRIVATE FEEDBACK</b>
      </div>
      <h1 className="mt-2 text-4xl font-black text-[#154733]">Recommendations</h1>
      <p className="mt-2 text-slate-600">
        Share a suggestion privately with the Duck Ratings admins. Recommendations are not shown publicly and are cleared on the first of each month (UTC).
      </p>

      {!user ? (
        <section className="mt-6 rounded-xl border bg-white p-6">
          <p>Sign in to send a private recommendation.</p>
        </section>
      ) : (
        <form onSubmit={submitRecommendation} className="mt-6 grid gap-5 rounded-xl border bg-white p-6">
          <label className="text-sm font-bold text-[#154733]">
            Subject
            <input
              required
              maxLength={50}
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Short summary"
              className="mt-2 w-full rounded-lg border p-3 font-normal text-slate-900"
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-500">
              {subject.length}/50
            </span>
          </label>

          <label className="text-sm font-bold text-[#154733]">
            Recommendation
            <textarea
              required
              maxLength={200}
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="What would you like us to improve?"
              className="mt-2 w-full resize-y rounded-lg border p-3 font-normal text-slate-900"
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-500">
              {message.length}/200
            </span>
          </label>

          {remainingMs > 0 && !loading && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
              You can send another recommendation in {hours}h {minutes}m {seconds}s.
            </p>
          )}
          {status && <p className="rounded-lg bg-slate-100 p-3 text-sm" role="status">{status}</p>}

          <button
            type="submit"
            disabled={loading || submitting || remainingMs > 0 || !subject.trim() || !message.trim()}
            className="rounded-lg bg-[#154733] p-3 font-bold text-white disabled:opacity-40"
          >
            {loading ? "Checking availability..." : submitting ? "Sending..." : "Send Recommendation"}
          </button>
        </form>
      )}
    </main>
  );
}

// ==========================================
// BROWSE CLASSES
// LOADS COURSES FROM courses.json
// ==========================================

function normalizeCourseCode(value) {
  return String(value || "")
    .toUpperCase()
    .replace(/\s+/g, "")
    .trim();
}

function BrowseClasses({ courses, professors, reviews, loading, error }) {
  const [discipline, setDiscipline] = useState("all");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [expanded, setExpanded] = useState(null);

  const courseReviewStats = useMemo(() => {
    const courseReviews = new Map();
    const allReviews = [
      ...professors.flatMap((professor) => professor.reviews || []),
      ...Object.values(reviews).flat(),
    ];

    allReviews.forEach((review) => {
      const code = normalizeCourseCode(review.course || review.course_code);
      if (!code) return;

      if (!courseReviews.has(code)) courseReviews.set(code, []);
      courseReviews.get(code).push(review);
    });

    return courseReviews;
  }, [professors, reviews]);

  const filtered = useMemo(() => {
    return courses.filter((course) => {
      const matchesDiscipline =
        discipline === "all" ||
        course.discipline === discipline;

      const searchText =
        `${course.code} ${course.title}`.toLowerCase();

      const matchesSearch = searchText.includes(
        search.trim().toLowerCase()
      );

      const courseLevel = Math.floor(
        parseInt(course.number, 10) / 100
      );

      const matchesLevel =
        level === "all" ||
        courseLevel === Number(level);

      return (
        matchesDiscipline &&
        matchesSearch &&
        matchesLevel
      );
    });
  }, [courses, discipline, search, level]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8">
        <div className="flex items-center gap-2 text-[#5F8E3E]">
          <GraduationCap size={20} />
          <span className="font-bold">
            COURSE CATALOG
          </span>
        </div>

        <h1 className="mt-3 text-4xl font-black text-[#154733]">
          Browse Classes
        </h1>

        <p className="mt-2 text-slate-600">
          Find University of Oregon courses by
          discipline, course number, or level.
        </p>
      </div>

      <div className="grid gap-4 rounded-2xl border bg-white p-6 md:grid-cols-3">
        <label className="font-bold">
          Discipline

          <select
            value={discipline}
            onChange={(e) =>
              setDiscipline(e.target.value)
            }
            className="mt-2 w-full rounded-lg border p-3"
          >
            <option value="all">
              All Disciplines
            </option>

            {disciplines.map(([code, name]) => (
              <option key={code} value={code}>
                {code} - {name}
              </option>
            ))}
          </select>
        </label>

        <label className="font-bold">
          Search Courses

          <input
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            placeholder="Example: BA 101"
            className="mt-2 w-full rounded-lg border p-3"
          />
        </label>

        <label className="font-bold">
          Course Level

          <select
            value={level}
            onChange={(e) =>
              setLevel(e.target.value)
            }
            className="mt-2 w-full rounded-lg border p-3"
          >
            <option value="all">
              All Levels
            </option>

            {[1, 2, 3, 4, 5].map((number) => (
              <option
                key={number}
                value={number}
              >
                {number}00 Level
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && (
        <p className="mt-6">
          Loading courses...
        </p>
      )}

      {error && (
        <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
          {error}
          <p className="mt-2 text-sm">
            Make sure courses.json is inside
            the public folder.
          </p>
        </div>
      )}

      {!loading && !error && (
        <>
          <p className="my-6 text-sm text-slate-500">
            {filtered.length} courses found
          </p>

          <div className="space-y-3">
            {filtered.map((course) => {
              const courseReviews =
                courseReviewStats.get(normalizeCourseCode(course.code)) || [];
              const courseGrade = averageGrade(courseReviews);
              const courseDifficulty = average(courseReviews, "difficulty");

              return (
                <article
                  key={course.code}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                <button
                  type="button"
                  onClick={() =>
                    setExpanded(
                      expanded === course.code
                        ? null
                        : course.code
                    )
                  }
                  className="flex w-full items-center justify-between text-left"
                >
                  <div>
                    <h2 className="text-xl font-black text-[#154733]">
                      {course.code}
                    </h2>

                    <p className="mt-1">
                      {course.title}
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      Credits: {course.credits}
                    </p>

                  </div>

                  {expanded === course.code ? (
                    <ChevronUp />
                  ) : (
                    <ChevronDown />
                  )}
                </button>

                <div className="mt-3 flex flex-wrap gap-2 border-t pt-3 text-sm">
                  <span className="rounded-full bg-slate-100 px-3 py-1">
                    Average grade: {courseGrade
                      ? `${courseGrade.label} (${courseGrade.points} GPA)`
                      : "N/A"}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1">
                    Average difficulty: {courseDifficulty === "N/A"
                      ? "N/A"
                      : `${courseDifficulty}/5`}
                  </span>
                </div>

                {expanded === course.code && (
                  (() => {
                    const rankedProfessors = professors
                      .map((professor) => {
                        const professorReviews = [
                          ...(professor.reviews || []),
                          ...(reviews[professor.id] || []),
                        ];
                        const courseReviews = professorReviews.filter((review) =>
                          normalizeCourseCode(review.course || review.course_code) ===
                          normalizeCourseCode(course.code)
                        );

                        return {
                          professor,
                          courseReviews,
                          quality: Number(average(courseReviews, "quality")),
                          grade: averageGrade(courseReviews),
                          difficulty: average(courseReviews, "difficulty"),
                          devicePolicy: averageDevicePolicy(courseReviews),
                          topAttributes: topAttributesByGroup(courseReviews),
                        };
                      })
                      .filter(({ courseReviews }) => courseReviews.length > 0)
                      .sort((a, b) =>
                        (b.quality || 0) - (a.quality || 0) ||
                        a.professor.name.localeCompare(b.professor.name)
                      );

                    return (
                      <div className="mt-4 border-t pt-4 text-sm text-slate-600">
                        <p>
                          Discipline:{" "}
                          {disciplines.find(
                            ([code]) => code === course.discipline
                          )?.[1] || course.discipline}
                        </p>

                        <p className="mt-2">
                          Course Number: {course.number}
                        </p>

                        <div className="mt-4">
                          <h3 className="mb-2 font-bold text-[#154733]">
                            Professors Reviewed for This Course
                          </h3>

                          {rankedProfessors.length > 0 ? (
                            <div className="divide-y rounded-lg border bg-white">
                              {rankedProfessors.map(({ professor, courseReviews, quality, grade, difficulty, devicePolicy, topAttributes }) => (
                                <div
                                  key={professor.id}
                                  className="flex items-center justify-between gap-3 p-3"
                                >
                                  <div>
                                    <p className="font-bold text-slate-900">
                                      {professor.name}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      {courseReviews.length} review{courseReviews.length === 1 ? "" : "s"}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      Average grade: {grade ? `${grade.label} (${grade.points} GPA)` : "N/A"}
                                      {" · "}
                                      Average difficulty: {difficulty === "N/A" ? "N/A" : `${difficulty}/5`}
                                    </p>
                                    {devicePolicy && (
                                      <p className="mt-1 text-xs font-semibold text-[#154733]">
                                        Device policy: {devicePolicy.label}
                                        {devicePolicy.percentage ? ` (${devicePolicy.percentage}%)` : ""}
                                      </p>
                                    )}
                                    <div className="mt-2 space-y-1">
                                      {Object.entries(topAttributes).map(([group, attributes]) => attributes.length > 0 && (
                                        <p key={group} className="text-xs text-slate-500">
                                          <span className="font-semibold">{group}:</span>{" "}
                                          {attributes.join(" · ")}
                                        </p>
                                      ))}
                                    </div>
                                  </div>
                                  <b className="text-[#154733]">
                                    {quality.toFixed(1)} / 5
                                  </b>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p>No professor reviews yet for this course.</p>
                          )}
                        </div>

                        <p className="mt-4">
                          Course availability and instructors
                          may vary by term.
                        </p>
                      </div>
                    );
                  })()
                )}
                </article>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="rounded-xl border bg-white p-6">
              No matching courses found.
              Try changing your filters.
            </div>
          )}
        </>
      )}
    </main>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {
  const [professors, setProfessors] = useState([]);
  const [tab, setTab] = useState("browse");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("rating");

  const [reviews, setReviews] = useState({});

  const [reviewSearch, setReviewSearch] = useState("");
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState("");

  const [facultyLoading, setFacultyLoading] = useState(true);
  const [facultyError, setFacultyError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`${import.meta.env.BASE_URL}${FACULTY_FILE}`, { cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data)) throw new Error("Faculty.json must contain an array");
        if (active) setProfessors(data.filter(p => p && p.name).map((p, index) => ({
          ...p,
          id: p.id || `faculty-${index}`,
          discipline: p.department || p.dept || p.college || "Unspecified",
          dept: p.department || p.dept || p.college || "University of Oregon",
          reviews: Array.isArray(p.reviews) ? p.reviews : []
        })));
      })
      .catch(error => { if (active) setFacultyError(`Unable to load ${FACULTY_FILE}: ${error.message}`); })
      .finally(() => { if (active) setFacultyLoading(false); });
    return () => { active = false; };
  }, []);
  const [user, setUser] = useState(null);
  const [signInOpen, setSignInOpen] = useState(false);
  const [disciplineFilter, setDisciplineFilter] = useState("all");
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setUser(null);
        return;
      }
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      const { data, error } = await supabase
        .from("reviews")
        .select(`
          id,
          professor_id,
          course_code,
          grade,
          quality,
          difficulty,
          clarity,
          helpfulness,
          attributes,
          device_policy,
          review_text
        `)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error loading reviews:", error.message);
        return;
      }

      if (!active) return;

      const grouped = {};

      for (const row of data || []) {
        const professorId = String(row.professor_id);

        if (!grouped[professorId]) {
          grouped[professorId] = [];
        }

        grouped[professorId].push({
          id: row.id,
          course: row.course_code,
          grade: row.grade,
          quality: row.quality,
          difficulty: row.difficulty,
          clarity: row.clarity,
          helpfulness: row.helpfulness,
          attributes: row.attributes || [],
          device_policy: row.device_policy,
          text: row.review_text,
        });
      }

      setReviews(grouped);
    }

    if (isSupabaseConfigured && supabase) {
      loadReviews();
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCourses() {
      try {
        const response = await fetch(
          `${import.meta.env.BASE_URL}courses.json`
        );

        if (!response.ok) {
          throw new Error(`Could not load courses.json (${response.status})`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Course database must contain an array.");
        }

        let dynamicCourses = [];

        if (isSupabaseConfigured && supabase) {
          const { data: storedCourses, error } = await supabase
            .from("course_catalog")
            .select("code, discipline, number, title, credits, source")
            .order("code", { ascending: true });

          if (error) {
            console.error("Error loading added courses:", error.message);
          } else {
            dynamicCourses = storedCourses || [];
          }
        }

        const combinedCourses = new Map();

        [...data, ...dynamicCourses].forEach((catalogCourse) => {
          if (!catalogCourse?.code) return;

          const code = String(catalogCourse.code).trim().toUpperCase();
          combinedCourses.set(code, {
            ...catalogCourse,
            code,
          });
        });

        if (active) {
          setCourses([...combinedCourses.values()]);
          setCoursesError("");
        }
      } catch (err) {
        if (active) {
          setCoursesError(err.message);
        }
      } finally {
        if (active) {
          setCoursesLoading(false);
        }
      }
    }

    loadCourses();

    return () => {
      active = false;
    };
  }, []);

  const [selected, setSelected] = useState(null);
  const [selectedAttributes, setSelectedAttributes] = useState([]);
  const [selectedDevicePolicy, setSelectedDevicePolicy] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const professorDisciplines = useMemo(
    () => [...new Set(professors.map((professor) => professor.discipline))]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b)),
    [professors]
  );
  const filteredProfessors = useMemo(() => {
    return professors
      .filter((professor) => {
        const matchesName = professor.name
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        const matchesDiscipline =
          disciplineFilter === "all" ||
          professor.discipline === disciplineFilter;

        return matchesName && matchesDiscipline;
      })
      .sort((a, b) => {
        if (sort === "name") {
          return a.name.localeCompare(b.name);
        }

        return (
          (Number(professorStats(b, reviews).quality) || 0) -
          (Number(professorStats(a, reviews).quality) || 0)
        );
      });
  }, [query, disciplineFilter, sort, reviews, professors]);

  const matchingProfessors = professors.filter(
    (professor) =>
      professor.name
        .toLowerCase()
        .includes(reviewSearch.trim().toLowerCase())
  );

  function chooseProfessor(professor) {
    setSelected(professor);
    setSubmitted(false);
    setSelectedAttributes([]);
    setSelectedDevicePolicy("");
    setFormKey((current) => current + 1);
  }

  function toggleAttribute(attribute) {
    setSelectedAttributes((current) => {
      if (current.includes(attribute)) {
        return current.filter(
          (item) => item !== attribute
        );
      }

      const group = Object.entries(attributeGroups).find(([, attributes]) =>
        attributes.includes(attribute)
      )?.[0];
      const selectedInGroup = current.filter((item) =>
        attributeGroups[group]?.includes(item)
      ).length;

      if (selectedInGroup >= 2) {
        return current;
      }

      return [...current, attribute];
    });
  }

  async function submitReview(event) {
    event.preventDefault();

    if (!user) {
      alert("Please sign in before submitting a review.");
      return;
    }

    if (!user.email || !user.email.toLowerCase().endsWith("@uoregon.edu")) {
      alert(
        "You must verify a University of Oregon email to submit reviews."
      );
      return;
    }

    const hasTwoPerGroup = Object.values(attributeGroups).every((attributes) =>
      selectedAttributes.filter((item) => attributes.includes(item)).length === 2
    );

    if (!selected || !hasTwoPerGroup || !selectedDevicePolicy) {
      alert("Please choose one teaching style and exactly two attributes from each classroom category.");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      alert("Reviews are unavailable because Supabase is not configured.");
      return;
    }

    const form = new FormData(event.currentTarget);

    const course = String(form.get("course") || "")
      .trim()
      .toUpperCase();

    const grade = String(form.get("grade") || "")
      .trim()
      .toUpperCase();

    const text = "";

    if (!/^[A-Z]{1,4} [0-9]{3}[A-Z]?$/.test(course)) {
      alert("Enter a valid course, such as BA 299 or BA 101Z.");
      return;
    }

    const professorId = String(selected.id);
    const { data: existingReviews, error: existingReviewError } = await supabase
      .from("reviews")
      .select("id, course_code")
      .eq("user_id", user.id)
      .eq("professor_id", professorId);

    if (existingReviewError) {
      console.error("Could not check for an existing review:", existingReviewError.message);
      alert("Could not verify whether you already reviewed this course. Please try again.");
      return;
    }

    let existingReview = existingReviews?.find(
      (savedReview) => normalizeCourseCode(savedReview.course_code) === normalizeCourseCode(course)
    );

    const courseExists = courses.some(
      (catalogCourse) =>
        String(catalogCourse.code).trim().toUpperCase() === course
    );

    if (!courseExists) {
      const isRealClass = window.confirm(
        `${course} is not in the course catalog. Is this a real University of Oregon class?`
      );

      const responseRecord = {
        course_code: course,
        user_id: user.id,
        is_real_class: isRealClass,
        recorded_at: new Date().toISOString(),
      };

      try {
        const savedResponses = JSON.parse(
          localStorage.getItem("courseCatalogResponses") || "[]"
        );
        localStorage.setItem(
          "courseCatalogResponses",
          JSON.stringify([...savedResponses, responseRecord])
        );
      } catch (error) {
        console.error("Could not save course response locally:", error);
      }

      if (isSupabaseConfigured && supabase) {
        const { error: responseError } = await supabase
          .from("course_catalog_responses")
          .insert(responseRecord);

        if (responseError) {
          console.error("Could not record course response:", responseError.message);
        }
      }

      if (!isRealClass) {
        alert("The course was not added to the catalog and the response was recorded.");
        return;
      }

      const [discipline, number] = course.split(" ");
      const addedCourse = {
        code: course,
        discipline,
        number,
        title: "User-reported course",
        credits: "N/A",
        source: "User-confirmed course",
        created_by: user.id,
      };

      setCourses((current) => {
        if (current.some((catalogCourse) => catalogCourse.code === course)) {
          return current;
        }
        return [...current, addedCourse].sort((a, b) =>
          String(a.code).localeCompare(String(b.code))
        );
      });

      if (isSupabaseConfigured && supabase) {
        const { error: catalogError } = await supabase
          .from("course_catalog")
          .upsert(addedCourse, { onConflict: "code" });

        if (catalogError) {
          console.error("Could not add course to the catalog:", catalogError.message);
        }
      }
    }

    const review = {
      course,
      grade,
      text,
      quality: Number(form.get("quality")),
      difficulty: Number(form.get("difficulty")),
      clarity: Number(form.get("clarity")),
      helpfulness: Number(form.get("helpfulness")),
      attributes: [...selectedAttributes],
      device_policy: selectedDevicePolicy,
    };

    const reviewRecord = {
      user_id: user.id,
      professor_id: professorId,
      course_code: review.course,
      grade: review.grade,
      quality: review.quality,
      difficulty: review.difficulty,
      clarity: review.clarity,
      helpfulness: review.helpfulness,
      attributes: review.attributes,
      device_policy: review.device_policy,
      review_text: review.text,
    };

    let saveError;

    if (existingReview) {
      const { data: updatedReview, error } = await supabase
        .from("reviews")
        .update(reviewRecord)
        .eq("id", existingReview.id)
        .eq("user_id", user.id)
        .select("id")
        .maybeSingle();
      saveError = error || (!updatedReview
        ? new Error("Review was not updated. Apply the review-replacement Supabase migration and try again.")
        : null);
    } else {
      const { error } = await supabase
        .from("reviews")
        .insert(reviewRecord);
      saveError = error;

      if (saveError?.code === "23505") {
        const { data: concurrentReviews, error: lookupError } = await supabase
          .from("reviews")
          .select("id, course_code")
          .eq("user_id", user.id)
          .eq("professor_id", professorId);

        if (!lookupError) {
          existingReview = concurrentReviews?.find(
            (savedReview) => normalizeCourseCode(savedReview.course_code) === normalizeCourseCode(course)
          );

          if (existingReview) {
            const { data: updatedReview, error: updateError } = await supabase
              .from("reviews")
              .update(reviewRecord)
              .eq("id", existingReview.id)
              .eq("user_id", user.id)
              .select("id")
              .maybeSingle();
            saveError = updateError || (!updatedReview
              ? new Error("Review was not updated. Apply the review-replacement Supabase migration and try again.")
              : null);
          }
        }
      }
    }

    if (saveError) {
      console.error("Supabase error:", saveError);
      if (saveError.code === "23505") {
        alert("Your previous review could not be replaced. Please refresh and try again.");
        return;
      }
      if (saveError.code === "42501") {
        alert("Supabase is denying access to reviews. Apply the latest review-access migration, then try again.");
        return;
      }
      alert("Review could not be saved: " + saveError.message);
      return;
    }

    // Update the page only after Supabase confirms success.
    const savedReview = existingReview
      ? { ...review, id: existingReview.id }
      : review;

    setReviews((current) => ({
      ...current,
      [selected.id]: [
        ...(current[selected.id] || []).filter(
          (saved) => !existingReview || saved.id !== existingReview.id
        ),
        savedReview,
      ],
    }));

    setSubmitted(true);
    setSelectedAttributes([]);
    setSelectedDevicePolicy("");
  }

  useEffect(() => {
    if (!signInOpen) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setSignInOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [signInOpen]);

  return (
    <div className="min-h-screen bg-[#F6F7F3] text-slate-900">
      {/* HEADER */}

      <header className="bg-[#154733] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#FEE123] bg-[#F6F7F3]" role="img" aria-label="Duck Ratings logo">
              <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
                <rect x="7" y="7" width="26" height="26" rx="6" fill="#154733" />
                <path d="M20 11l2.35 4.76 5.25.76-3.8 3.7.9 5.23L20 23l-4.7 2.45.9-5.23-3.8-3.7 5.25-.76L20 11z" fill="#FEE123" />
                <path d="M12 29h16" stroke="#F6F7F3" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>

            <div>
              <h1 className="text-lg font-black">
                Duck Ratings
              </h1>

              <p className="text-xs text-[#FEE123]">
                Independent Student Course &amp; Professor Reviews
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-2">
            {[
              ["browse", "Browse Professors"],
              ["classes", "Browse Classes"],
              ["review", "Leave a Review"],
              ["recommendations", "Recommendations"],
              ["information", "Information"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-2 text-sm font-bold ${
                  tab === key
                    ? "bg-[#FEE123] text-[#154733]"
                    : "bg-white/10 text-white"
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="rounded-lg border border-white/30 bg-white px-3 py-2 text-sm font-bold text-[#154733]"
            >
              {user ? "Account" : "Sign In"}
            </button>
          </nav>
        </div>
      </header>

      {facultyLoading && <p role="status" className="mx-auto max-w-6xl px-4 py-3 text-sm">Loading faculty directory...</p>}
      {facultyError && <p role="alert" className="mx-auto max-w-6xl px-4 py-3 text-sm text-red-700">{facultyError}</p>}

      {tab === "recommendations" && (
        <RecommendationForm user={user} />
      )}

      {/* BROWSE CLASSES */}

      {tab === "classes" && (
        <BrowseClasses
          courses={courses}
          professors={professors}
          reviews={reviews}
          loading={coursesLoading}
          error={coursesError}
        />
      )}

      {/* BROWSE PROFESSORS */}

      {tab === "browse" && (
        <main className="mx-auto max-w-6xl px-4 py-10">
          <div className="mb-8">
            <div className="flex items-center gap-2 text-[#5F8E3E]">
              <GraduationCap size={20} />
              <span className="font-bold">
                STUDENT DESIGNED
              </span>
            </div>

            <h1 className="mt-2 text-4xl font-black text-[#154733]">
              Browse Professors
            </h1>

            <p className="mt-2 text-slate-600">
              Search professors and explore student reviews.
            </p>
          </div>

          <div className="mb-5 flex flex-wrap gap-3">
            <div className="relative min-w-52 flex-1">
              <Search
                size={18}
                className="absolute left-3 top-3 text-slate-400"
              />

              <input
                value={query}
                onChange={(e) =>
                  setQuery(e.target.value)
                }
                placeholder="Search professor names"
                className="w-full rounded-lg border bg-white p-3 pl-10"
              />
            </div>

            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              aria-label="Filter professors by discipline"
              className="min-w-52 rounded-lg border bg-white p-3"
            >
              <option value="all">All Disciplines</option>
              {professorDisciplines.map((discipline) => (
                <option key={discipline} value={discipline}>
                  {discipline}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value)
              }
              className="rounded-lg border bg-white p-3"
            >
              <option value="rating">
                Highest Rated
              </option>

              <option value="name">
                Name A-Z
              </option>
            </select>
          </div>

          <div className="space-y-4">
            {filteredProfessors.map((professor) => {
              const stats = professorStats(
                professor,
                reviews
              );

              return (
                <article
                  key={professor.id}
                  className="rounded-2xl border bg-white shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpen(
                        open === professor.id
                          ? null
                          : professor.id
                      )
                    }
                    className="flex w-full flex-wrap items-center gap-5 p-5 text-left"
                  >
                    <div className="grid h-20 w-20 place-items-center rounded-xl bg-[#FEE123] text-3xl font-black text-[#154733]">
                      {stats.quality}
                    </div>

                    <div className="min-w-44 flex-1">
                      <h2 className="text-xl font-black text-[#154733]">
                        {professor.name}
                      </h2>

                      <p className="text-sm text-slate-500">
                        {professor.dept} · University of Oregon
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {Object.entries(stats.topAttributes).map(([group, attributes]) => attributes.length > 0 && (
                          <div key={group} className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                              {group}
                            </span>
                            {attributes.map((attribute) => (
                              <span
                                key={`${group}-${attribute}`}
                                className="rounded-full bg-[#154733]/10 px-2.5 py-1 text-xs font-semibold text-[#154733]"
                              >
                                {attribute}
                              </span>
                            ))}
                          </div>
                        ))}
                        {stats.devicePolicy && (
                          <span className="rounded-full bg-[#FEE123]/70 px-3 py-1 text-xs font-semibold text-[#154733]">
                            Device policy: {stats.devicePolicy.label}
                            {stats.devicePolicy.percentage
                              ? ` · ${stats.devicePolicy.percentage}%`
                              : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-5">
                      <div>
                        <b>{stats.difficulty}</b>

                        <p className="text-xs text-slate-500">
                          Difficulty
                        </p>
                      </div>

                      <div>
                        <b>{stats.quality}</b>

                        <p className="text-xs text-slate-500">
                          Quality
                        </p>
                      </div>

                      {open === professor.id ? (
                        <ChevronUp />
                      ) : (
                        <ChevronDown />
                      )}
                    </div>
                  </button>

                  {open === professor.id && (
                    <div className="border-t bg-[#F9FAF7] p-5">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <b className="text-[#154733]">
                          Student Reviews ({stats.all.length})
                        </b>

                        <button
                          type="button"
                          onClick={() => {
                            chooseProfessor(professor);
                            setTab("review");
                          }}
                          className="rounded-lg bg-[#154733] px-4 py-2 text-sm font-bold text-white"
                        >
                          + Leave a Review
                        </button>
                      </div>

                      <div className="space-y-3">
                        {stats.all.map((review, index) => (
                          <div
                            key={index}
                            className="rounded-lg border bg-white p-4"
                          >
                            <div className="flex flex-wrap gap-3 text-sm">
                              <b>{review.course}</b>

                              <span>
                                Quality {review.quality}/5
                              </span>

                              <span>
                                Difficulty {review.difficulty}/5
                              </span>

                              <span>
                                Grade: {review.grade}
                              </span>
                            </div>

                            <div className="my-2 flex flex-wrap gap-2">
                              {(review.attributes || []).map(
                                (attribute) => (
                                  <span
                                    key={attribute}
                                    className="rounded-full bg-slate-100 px-2 py-1 text-xs"
                                  >
                                    {attribute}
                                  </span>
                                )
                              )}
                            </div>

                            <p>{review.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </main>
      )}

      {/* LEAVE A REVIEW */}

      {tab === "review" && (
        <main className="mx-auto max-w-4xl px-4 py-10">
          <div className="flex items-center gap-2 text-[#5F8E3E]">
            <Star size={18} />
            <b>RATE A PROFESSOR</b>
          </div>

          <h1 className="mt-2 text-4xl font-black text-[#154733]">
            Leave a Review
          </h1>

          {!user && (
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="mt-6 rounded-xl border border-[#154733] bg-white px-5 py-3 font-bold text-[#154733]"
            >
              Sign in to submit a review
            </button>
          )}

          {!selected && (
            <section className="mt-6 rounded-xl border bg-white p-6">
              <label className="font-bold">
                Find Your Professor

                <input
                  autoFocus
                  value={reviewSearch}
                  onChange={(e) =>
                    setReviewSearch(e.target.value)
                  }
                  placeholder="Search professor names"
                  className="mt-3 w-full rounded-lg border p-3"
                />
              </label>

              <div className="mt-4 divide-y">
                {matchingProfessors.slice(0, 100).map((professor) => (
                  <button
                    key={professor.id}
                    type="button"
                    onClick={() =>
                     chooseProfessor(professor)
                    }
                    className="flex w-full justify-between p-3 text-left hover:bg-slate-50"
                  >
                    <span>
                      <b>{professor.name}</b>

                      <small className="block text-slate-500">
                        {professor.dept}
                      </small>
                    </span>

                    <span className="text-[#5F8E3E]">
                      Select
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {selected && submitted && (
            <section className="mt-6 rounded-xl border bg-white p-8 text-center">
              <h2 className="text-2xl font-black text-[#154733]">
                Review Submitted!
              </h2>

              <p className="mt-2">
                The professor's ratings and attributes
                have been updated.
              </p>

              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setTab("browse");
                    setOpen(selected.id);
                  }}
                  className="rounded-lg bg-[#154733] px-4 py-2 text-white"
                >
                  View Professor
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    setSubmitted(false);
                  }}
                  className="rounded-lg border px-4 py-2"
                >
                  Review Another
                </button>
              </div>
            </section>
          )}

          {selected && !submitted && (
            <form
              key={formKey}
              onSubmit={submitReview}
              className="mt-6 grid gap-5 rounded-xl border bg-white p-6"
            >
              <div className="flex justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-[#154733]">
                    {selected.name}
                  </h2>

                  <p className="text-sm text-slate-500">
                    {selected.dept}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-sm font-bold text-[#5F8E3E]"
                >
                  Change
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-bold">
                  Course Code

                  <input
                    required
                    name="course"
                    maxLength={9}
                    pattern="[A-Za-z]{1,4} [0-9]{3}[A-Za-z]?"
                    title="Example: MKTG 311Z"
                    placeholder="MKTG 311Z"
                    className="mt-2 w-full rounded-lg border p-3 uppercase"
                    onChange={(e) => {
                      const compact = e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "");

                      const letters =
                        (
                          compact.match(/^[A-Z]{0,4}/) ||
                          [""]
                        )[0];

                      const remainder = compact.slice(letters.length);
                      const numbers = remainder
                        .replace(/[^0-9]/g, "")
                        .slice(0, 3);
                      const suffix = remainder
                        .replace(/[^A-Z]/g, "")
                        .slice(0, 1);

                      e.target.value =
                        letters +
                        (numbers
                          ? " " + numbers + (suffix || "")
                          : "");
                    }}
                  />
                </label>

                <label className="text-sm font-bold">
                  Grade

                  <input
                    required
                    name="grade"
                    maxLength={2}
                    pattern="[A-Fa-f][+-]?"
                    title="Example: A, B+, C-"
                    placeholder="A-"
                    className="mt-2 w-full rounded-lg border p-3 uppercase"
                    onChange={(e) => {
                      const clean = e.target.value
                        .toUpperCase()
                        .replace(/[^A-F+-]/g, "");

                      const letter =
                        (
                          clean.match(/^[A-F]/) ||
                          [""]
                        )[0];

                      const modifier = letter
                        ? (
                            clean
                              .slice(1)
                              .match(/[+-]/) ||
                            [""]
                          )[0]
                        : "";

                      e.target.value =
                        letter + modifier;
                    }}
                  />
                </label>
              </div>

              <RatingButtons
                name="quality"
                label="Overall Quality"
              />

              <RatingButtons
                name="difficulty"
                label="Difficulty"
                defaultValue={3}
              />

              <RatingButtons
                name="clarity"
                label="Clarity"
              />

              <RatingButtons
                name="helpfulness"
                label="Helpfulness"
              />

              <DevicePolicySwitch
                value={selectedDevicePolicy}
                onChange={setSelectedDevicePolicy}
              />

              <fieldset>
                <legend className="font-bold text-[#154733]">
                  Classroom Attributes (
                  {selectedAttributes.length}/6)
                </legend>

                <p className="mb-4 text-sm text-slate-500">
                  Select exactly two attributes from each category.
                </p>

                {Object.entries(attributeGroups).map(
                  ([group, attributes]) => (
                    <div
                      key={group}
                      className="mb-4"
                    >
                      <h3 className="mb-2 text-sm font-bold">
                        {group} ({selectedAttributes.filter((item) => attributes.includes(item)).length}/2)
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {attributes.map((attribute) => {
                          const active =
                            selectedAttributes.includes(
                              attribute
                            );

                          return (
                            <button
                              key={attribute}
                              type="button"
                              disabled={
                                !active &&
                                selectedAttributes.filter((item) => attributes.includes(item)).length >= 2
                              }
                              onClick={() =>
                                toggleAttribute(attribute)
                              }
                              className={`rounded-full border px-3 py-2 text-xs font-semibold ${
                                active
                                  ? "bg-[#154733] text-white"
                                  : "bg-white disabled:opacity-40"
                              }`}
                            >
                              {attribute}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )
                )}
              </fieldset>
              {user ? (
                <button
                  type="submit"
                  disabled={
                    selectedAttributes.length !== 6 ||
                    !Object.values(attributeGroups).every((attributes) =>
                      selectedAttributes.filter((item) => attributes.includes(item)).length === 2
                    ) ||
                    !selectedDevicePolicy
                  }
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#154733] p-3 font-bold text-white disabled:opacity-40"
                >
                  <MessageSquare size={18} />
                  Submit Review
                </button>
              ) : (
                <p className="rounded-lg bg-yellow-100 p-3 text-sm">
                  Please sign in with your email before submitting a review.
                </p>
              )}
            </form>
          )}
        </main>
      )}

      {/* SIGN IN MODAL */}

      {signInOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSignInOpen(false);
            }
          }}
        >
          <div className="relative w-full max-w-md">
            <button
              type="button"
              onClick={() => setSignInOpen(false)}
              className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200"
              aria-label="Close sign-in window"
            >
              ×
            </button>
            <EmailLogin onUserChange={setUser} />
          </div>
        </div>
      )}

      {/* FOOTER */}

      <footer className="mx-auto max-w-6xl border-t px-4 py-6 text-center text-xs text-slate-500">
        Duck Ratings is an independent student-created platform. It is not affiliated with, sponsored by, or endorsed by the University of Oregon.
      </footer>

      {/* INFORMATION PAGE */}

      {tab === "information" && (
        <main className="mx-auto max-w-5xl px-4 py-10">
          <div className="mb-8">
            <div className="flex items-center gap-2 text-[#5F8E3E]">
              <Info size={20} />
              <b>INFORMATION &amp; CONCERNS</b>
            </div>
            <h1 className="mt-2 text-4xl font-black text-[#154733]">
              About Duck Ratings
            </h1>
            <p className="mt-3 max-w-3xl text-slate-600">
              This page explains the purpose of Duck Ratings and how we respond to concerns about student reviews, privacy, accessibility, trademarks, and university policies.
            </p>
          </div>

          <div className="grid gap-4">
            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold text-[#154733]">Independence and affiliation</h2>
              <p className="mt-2 text-slate-600">
                Duck Ratings is an independent student-created platform. It is not affiliated with, sponsored by, or endorsed by the University of Oregon. University names, course information, and faculty directory information are used for identification and descriptive purposes, not to imply official approval.
              </p>
            </section>

            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold text-[#154733]">Review standards</h2>
              <p className="mt-2 text-slate-600">
                Reviews should describe the reviewer&apos;s own experience and evaluate course delivery, workload, accessibility, and teaching practices. We do not intend to publish threats, harassment, discriminatory statements, personal identifying information, confidential records, impersonation, or knowingly false information.
              </p>
              <p className="mt-2 text-slate-600">
                Reviews reflect individual opinions and should not be presented as verified facts or as statements by the University.
              </p>
            </section>

            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold text-[#154733]">University policies and trademarks</h2>
              <p className="mt-2 text-slate-600">
                Duck Ratings is designed to coexist with applicable University of Oregon policies and guidelines. We ask users not to use University logos, seals, names, or branding in a way that suggests an official relationship. The Duck Ratings logo is an original, separate mark.
              </p>
              <p className="mt-2 text-slate-600">
                If a concern involves a specific University policy or guideline, it may be reviewed alongside the relevant official policy before any action is taken.
              </p>
            </section>

            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold text-[#154733]">Privacy and responsible use</h2>
              <p className="mt-2 text-slate-600">
                Do not post private addresses, phone numbers, student records, passwords, confidential personnel information, or information belonging to third parties. Access to posting and private recommendations is protected through account authentication where enabled.
              </p>
            </section>

            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold text-[#154733]">Corrections and concern requests</h2>
              <p className="mt-2 text-slate-600">
                If information is inaccurate, a review raises a serious concern, or an individual requests correction or removal, submit the details through the private Recommendations tab. Include the relevant course or professor name and a concise explanation; do not include unnecessary personal information.
              </p>
              <button
                type="button"
                onClick={() => setTab("recommendations")}
                className="mt-4 rounded-lg bg-[#154733] px-4 py-3 font-bold text-white"
              >
                Submit a Concern
              </button>
            </section>

            <section className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
              <b>Good-faith notice:</b> This page provides general website information and is not legal advice. We evaluate concerns in good faith and may update or remove content when needed to address safety, accuracy, privacy, or policy concerns.
            </section>
          </div>
        </main>
      )}
    </div>
  );
}