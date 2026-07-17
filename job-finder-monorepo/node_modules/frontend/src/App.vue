<template>
  <div class="container">
    <h1>Developer Job Finder</h1>

    <div class="tabs">
      <button
        :class="{ active: activeTab === 'aggregated' }"
        @click="switchTab('aggregated')"
      >
        Aggregated Jobs
      </button>

      <button
        :class="{ active: activeTab === 'companies' }"
        @click="switchTab('companies')"
      >
        Company Career Pages
      </button>
    </div>

    <div class="filters">
      <input
        v-model="searchText"
        placeholder="Filter by company, title, location..."
      />

      <select v-model="typeFilter">
        <option value="all">All</option>
        <option value="company-live">Live company jobs</option>
        <option value="company-search">Career search links</option>
        <option value="linkedin">LinkedIn links</option>
        <option value="aggregated">Aggregated API jobs</option>
      </select>

      <label class="checkbox">
        <input type="checkbox" v-model="visaOnly" />
        Visa/Relocation only
      </label>
    </div>

    <div v-if="loading" class="loading">
      Loading jobs...
    </div>

    <div v-else-if="filteredJobs.length === 0" class="empty">
      No matching jobs found.
    </div>

    <div v-else>
      <p class="count">
        Showing {{ filteredJobs.length }} jobs
      </p>

      <div
        v-for="(job, index) in filteredJobs"
        :key="`${job.company}-${job.title}-${index}`"
        class="job-card"
      >
        <div class="card-header">
          <div>
            <h3>{{ job.title }}</h3>
            <p class="company">{{ job.company }}</p>
          </div>

          <span
            class="badge"
            :class="{
              live: job.type === 'company-live',
              search: job.type === 'company-search',
              linkedin: job.type === 'linkedin'
            }"
          >
            {{ badgeText(job) }}
          </span>
        </div>

        <p><b>Location:</b> {{ job.location }}</p>
        <p><b>Source:</b> {{ job.source }}</p>

        <p v-if="job.description" class="description">
          {{ cleanDescription(job.description) }}
        </p>

        <p v-if="job.score > 0" class="highlight">
          ✅ Visa / Relocation / Keyword match
        </p>

        <a :href="job.url" target="_blank">
          Apply / View Opening
        </a>
      </div>
    </div>
  </div>
</template>

<script>
import axios from "axios";

export default {
  data() {
    return {
      activeTab: "aggregated",
      jobs: [],
      loading: true,
      searchText: "",
      visaOnly: false,
      typeFilter: "all"
    };
  },

  computed: {
    filteredJobs() {
      let result = this.jobs;

      if (this.searchText.trim()) {
        const text = this.searchText.toLowerCase();

        result = result.filter((job) => {
          return `
            ${job.title || ""}
            ${job.company || ""}
            ${job.location || ""}
            ${job.source || ""}
            ${job.description || ""}
          `
            .toLowerCase()
            .includes(text);
        });
      }

      if (this.visaOnly) {
        result = result.filter((job) => job.score > 0);
      }

      if (this.typeFilter !== "all") {
        result = result.filter((job) => job.type === this.typeFilter);
      }

      return result;
    }
  },

  async mounted() {
    await this.loadJobs();
  },

  methods: {
    async switchTab(tab) {
      this.activeTab = tab;
      this.typeFilter = "all";
      await this.loadJobs();
    },

    async loadJobs() {
      try {
        this.loading = true;

        const endpoint =
          this.activeTab === "companies" ? "/company-jobs" : "/jobs";

        const response = await axios.get(endpoint);
        this.jobs = response.data;
      } catch (error) {
        console.error("Error loading jobs:", error);
        this.jobs = [];
      } finally {
        this.loading = false;
      }
    },

    cleanDescription(description) {
      if (!description) return "";

      return description
        .replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 350);
    },

    badgeText(job) {
      if (job.type === "company-live") return "Live";
      if (job.type === "company-search") return "Career Search";
      if (job.type === "linkedin") return "LinkedIn";
      return "Aggregated";
    }
  }
};
</script>

<style>
.container {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px;
  font-family: Arial, sans-serif;
}

h1 {
  margin-bottom: 18px;
}

.tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}

.tabs button {
  padding: 10px 16px;
  border: 1px solid #ccc;
  background: #f4f4f4;
  cursor: pointer;
  border-radius: 8px;
  font-weight: 600;
}

.tabs button.active {
  background: #0a66c2;
  color: white;
  border-color: #0a66c2;
}

.filters {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.filters input {
  padding: 10px;
  min-width: 300px;
  border: 1px solid #ccc;
  border-radius: 8px;
}

.filters select {
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 8px;
}

.checkbox {
  display: flex;
  gap: 6px;
  align-items: center;
}

.loading,
.empty {
  padding: 20px;
  background: #f9f9f9;
  border-radius: 8px;
}

.count {
  color: #555;
}

.job-card {
  border: 1px solid #ddd;
  padding: 18px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: #ffffff;
}

.job-card:hover {
  background: #f9f9f9;
}

.card-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.company {
  font-weight: bold;
  color: #333;
}

.description {
  color: #555;
  line-height: 1.45;
}

.highlight {
  color: green;
  font-weight: bold;
}

.apply-link {
  display: inline-block;
  margin-top: 10px;
  padding: 9px 14px;
  background: #0a66c2;
  color: white;
  text-decoration: none;
  border-radius: 6px;
}

.apply-link:hover {
  background: #004182;
}

.badge {
  padding: 6px 10px;
  border-radius: 999px;
  background: #eee;
  font-size: 12px;
  white-space: nowrap;
}

.badge.live {
  background: #d7f5df;
  color: #176b2c;
}

.badge.search {
  background: #fff2cc;
  color: #8a5a00;
}

.badge.linkedin {
  background: #dcecff;
  color: #0a66c2;
}
</style>