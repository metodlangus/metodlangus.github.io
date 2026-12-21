// MyPostContainerModule
(function() {
    let postDetails = [];
    let WindowBaseUrl, isBlogger;

    const defaults = {
        WindowBaseUrl: '',
        isBlogger: true
    };

    function initExplorePosts() {
        const container = document.getElementById('explorePostsContainer');
        const status = document.getElementById('explorePostsStatus');
        const feedUrl = container.dataset.feedUrl || `${WindowBaseUrl}/data/explore-posts.json`;
        const reliveFeedUrl = container.dataset.reliveFeedUrl;
        const includeReliveToggle = document.getElementById('includeRelivePosts');
        const includeReliveOptionsToggle = document.getElementById('includeReliveOptionsToggle');
        const includeReliveOptions = document.getElementById('includeReliveOptions');
        const cacheBaseKey = `explore-posts:${window.location.pathname}`;
        const selectedModeKey = `${cacheBaseKey}:selected-mode`;
        const includeReliveKey = `${cacheBaseKey}:include-relive`;
        const cacheDurationMs = 30 * 60 * 1000;
        const batchSize = 12;
        const sentinel = document.createElement('div');
        const sortOptions = Array.from(
            document.querySelectorAll('input[name="explore-post-order"]')
        );
        const sortModes = ['random', 'newest', 'year-cycle-past', 'year-cycle-future'];
        let sortMode = readSelectedMode();
        let includeRelivePosts = readIncludeRelivePreference();
        let posts = [];
        let sourcePosts = null;
        let nextPostIndex = 0;
        let isLoading = false;
        let observer;

        sentinel.className = 'postcards-load-sentinel';
        sentinel.style.gridColumn = '1 / -1';
        container.appendChild(sentinel);
        sortOptions.forEach(option => {
            option.checked = option.value === sortMode;
            option.disabled = true;
            option.addEventListener('change', () => {
                if (option.checked) {
                    changeSortMode(option.value);
                }
            });
        });
        if (includeReliveToggle) {
            includeReliveToggle.checked = includeRelivePosts;
            includeReliveToggle.disabled = true;
            includeReliveToggle.addEventListener('change', () => {
                changeIncludeRelivePosts(includeReliveToggle.checked);
            });
        }
        if (includeReliveOptionsToggle && includeReliveOptions) {
            includeReliveOptionsToggle.addEventListener('click', () => {
                const isExpanded = includeReliveOptionsToggle.getAttribute('aria-expanded') === 'true';
                includeReliveOptionsToggle.setAttribute('aria-expanded', String(!isExpanded));
                includeReliveOptions.hidden = isExpanded;
            });
        }

        function readSelectedMode() {
            try {
                const savedMode = sessionStorage.getItem(selectedModeKey);
                if (savedMode === 'year-cycle') {
                    return 'year-cycle-past';
                }
                return sortModes.includes(savedMode) ? savedMode : 'random';
            } catch (error) {
                console.warn('Could not read the explore posts sort preference:', error);
                return 'random';
            }
        }

        function saveSelectedMode() {
            try {
                sessionStorage.setItem(selectedModeKey, sortMode);
            } catch (error) {
                console.error('Could not save the explore posts sort preference:', error);
            }
        }

        function readIncludeRelivePreference() {
            try {
                const savedPreference = sessionStorage.getItem(includeReliveKey);
                return savedPreference === null
                    ? Boolean(includeReliveToggle?.checked)
                    : savedPreference === 'true';
            } catch (error) {
                console.warn('Could not read the explore posts source preference:', error);
                return Boolean(includeReliveToggle?.checked);
            }
        }

        function saveIncludeRelivePreference() {
            try {
                sessionStorage.setItem(includeReliveKey, String(includeRelivePosts));
            } catch (error) {
                console.error('Could not save the explore posts source preference:', error);
            }
        }

        function getCacheKey(mode, includeRelive = includeRelivePosts) {
            const source = includeRelive ? 'with-relive' : 'blog-only';
            return `${cacheBaseKey}:${mode}:${source}`;
        }

        function setStatus(message) {
            status.replaceChildren();
            status.textContent = message;
        }

        function readCachedState(mode = sortMode) {
            let savedState;
            const cacheKey = getCacheKey(mode);
            try {
                const serializedState = sessionStorage.getItem(cacheKey);
                if (!serializedState) {
                    return null;
                }
                savedState = JSON.parse(serializedState);
            } catch (error) {
                console.warn('Could not read the explore posts cache:', error);
                return null;
            }

            const isValid = savedState &&
                Array.isArray(savedState.posts) &&
                savedState.posts.every(post =>
                    post &&
                    typeof post.postId === 'string' &&
                    typeof post.title === 'string' &&
                    typeof post.url === 'string'
                ) &&
                Number.isInteger(savedState.loadedCount) &&
                savedState.loadedCount >= 0 &&
                Number.isFinite(savedState.scrollY) &&
                Number.isFinite(savedState.expiresAt) &&
                savedState.expiresAt > Date.now();

            if (!isValid) {
                try {
                    sessionStorage.removeItem(cacheKey);
                } catch (error) {
                    console.warn('Could not clear the invalid explore posts cache:', error);
                }
                return null;
            }

            return savedState;
        }

        function saveCachedState(mode = sortMode) {
            if (!posts.length) {
                return;
            }

            try {
                sessionStorage.setItem(getCacheKey(mode), JSON.stringify({
                    posts,
                    loadedCount: nextPostIndex,
                    scrollY: window.scrollY,
                    expiresAt: Date.now() + cacheDurationMs
                }));
            } catch (error) {
                console.error('Could not save the explore posts cache:', error);
            }
        }

        function createPostCard(post) {
            const entry = document.createElement('div');
            entry.className = 'photo-entry';

            const article = document.createElement('article');
            article.className = 'my-post-outer-container';

            const postContainer = document.createElement('div');
            postContainer.className = 'post';

            if (post.labelSix) {
                const tagContainer = document.createElement('div');
                tagContainer.className = 'my-tag-container';

                const labelSix = document.createElement('a');
                labelSix.className = 'my-labels label-six';
                labelSix.href = post.labelSixUrl;
                labelSix.textContent = post.labelSix;
                tagContainer.appendChild(labelSix);
                postContainer.appendChild(tagContainer);
            }

            const postLink = document.createElement('a');
            postLink.className = 'my-post-link';
            postLink.href = post.url;
            postLink.setAttribute('aria-label', post.title);

            const titleContainer = document.createElement('div');
            titleContainer.className = 'my-title-container';

            if (post.labelOne) {
                const labelOne = document.createElement('span');
                labelOne.className = 'my-labels';
                labelOne.textContent = post.labelOne;
                titleContainer.appendChild(labelOne);
            }

            const title = document.createElement('h2');
            title.className = 'my-title';
            title.textContent = post.title;
            titleContainer.appendChild(title);
            postLink.appendChild(titleContainer);
            postContainer.appendChild(postLink);

            const metadataContainer = document.createElement('div');
            metadataContainer.className = 'my-meta-data';
            const authorDate = document.createElement('div');
            authorDate.className = 'author-date';
            const publishedDate = new Date(post.published);
            authorDate.textContent = `Dne ${publishedDate.toLocaleDateString('sl-SI', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            })}`;
            metadataContainer.appendChild(authorDate);
            postContainer.appendChild(metadataContainer);

            const thumbnailContainer = document.createElement('div');
            thumbnailContainer.className = 'my-thumbnail';
            thumbnailContainer.id = `post-snippet-${post.postId}`;

            const thumbnail = document.createElement('div');
            thumbnail.className = 'my-snippet-thumbnail';

            const image = document.createElement('img');
            image.src = post.thumbnail;
            image.alt = `Thumbnail image for post: ${post.title}`;
            image.loading = 'lazy';
            image.decoding = 'async';
            thumbnail.appendChild(image);
            thumbnailContainer.appendChild(thumbnail);
            postContainer.appendChild(thumbnailContainer);

            article.appendChild(postContainer);
            entry.appendChild(article);
            return entry;
        }

        function loadPosts(count) {
            if (isLoading || nextPostIndex >= posts.length) {
                return;
            }

            isLoading = true;
            const endIndex = Math.min(nextPostIndex + count, posts.length);
            const fragment = document.createDocumentFragment();

            while (nextPostIndex < endIndex) {
                fragment.appendChild(createPostCard(posts[nextPostIndex]));
                nextPostIndex += 1;
            }

            container.insertBefore(fragment, sentinel);
            isLoading = false;
            saveCachedState();

            if (nextPostIndex >= posts.length) {
                observer?.disconnect();
                window.removeEventListener('scroll', checkSentinelPosition);
                sentinel.style.display = 'none';
                setStatus('Pregledali ste vse objave.');
            } else {
                sentinel.style.display = '';
                setStatus('');
            }
        }

        function loadNextBatch() {
            loadPosts(batchSize);
        }

        function checkSentinelPosition() {
            if (sentinel.getBoundingClientRect().top <= window.innerHeight + 800) {
                loadNextBatch();
            }
        }

        function shuffle(items) {
            for (let index = items.length - 1; index > 0; index -= 1) {
                const swapIndex = Math.floor(Math.random() * (index + 1));
                [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
            }
        }

        function getPublishedTimestamp(post) {
            const timestamp = Date.parse(post.published);
            return Number.isFinite(timestamp) ? timestamp : 0;
        }

        function getMonthDayPosition(dateString) {
            const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateString);
            const date = match
                ? new Date(Date.UTC(2000, Number(match[2]) - 1, Number(match[3])))
                : new Date(dateString);

            if (Number.isNaN(date.getTime())) {
                return 0;
            }

            return Math.floor(Date.UTC(2000, date.getUTCMonth(), date.getUTCDate()) / 86400000);
        }

        function orderPosts(items, mode) {
            const orderedPosts = items.slice();

            if (mode === 'random') {
                shuffle(orderedPosts);
            } else if (mode === 'newest') {
                orderedPosts.sort((first, second) =>
                    getPublishedTimestamp(second) - getPublishedTimestamp(first)
                );
            } else {
                const today = new Date();
                const todayPosition = Math.floor(
                    Date.UTC(2000, today.getMonth(), today.getDate()) / 86400000
                );
                orderedPosts.sort((first, second) => {
                    const firstPostPosition = getMonthDayPosition(first.published);
                    const secondPostPosition = getMonthDayPosition(second.published);
                    const firstDistance = mode === 'year-cycle-future'
                        ? (firstPostPosition - todayPosition + 366) % 366
                        : (todayPosition - firstPostPosition + 366) % 366;
                    const secondDistance = mode === 'year-cycle-future'
                        ? (secondPostPosition - todayPosition + 366) % 366
                        : (todayPosition - secondPostPosition + 366) % 366;
                    return firstDistance - secondDistance ||
                        getPublishedTimestamp(second) - getPublishedTimestamp(first);
                });
            }

            return orderedPosts;
        }

        function restoreCachedState(cachedState) {
            posts = cachedState.posts;
            const restoredCount = Math.min(cachedState.loadedCount, posts.length);
            if (restoredCount) {
                loadPosts(restoredCount);
                window.scrollTo(0, cachedState.scrollY);
                saveCachedState();
            } else {
                loadNextBatch();
            }
        }

        function observeNextBatch() {
            if (nextPostIndex >= posts.length) {
                return;
            }

            if ('IntersectionObserver' in window) {
                observer = new IntersectionObserver(entries => {
                    if (entries.some(entry => entry.isIntersecting)) {
                        loadNextBatch();
                    }
                }, { rootMargin: '800px 0px' });
                observer.observe(sentinel);
            } else {
                window.addEventListener('scroll', checkSentinelPosition, { passive: true });
                checkSentinelPosition();
            }
        }

        function changeSortMode(newMode) {
            if (!sortModes.includes(newMode) || newMode === sortMode || !sourcePosts) {
                return;
            }

            sortMode = newMode;
            saveSelectedMode();
            observer?.disconnect();
            observer = undefined;
            window.removeEventListener('scroll', checkSentinelPosition);
            container.replaceChildren(sentinel);
            sentinel.style.display = '';
            nextPostIndex = 0;
            isLoading = false;

            const cachedState = readCachedState();
            if (cachedState) {
                setStatus('Obnavljanje objav ...');
                restoreCachedState(cachedState);
            } else {
                setStatus('Razvrščanje objav ...');
                posts = orderPosts(sourcePosts, sortMode);
                window.scrollTo(0, 0);
                loadNextBatch();
            }

            observeNextBatch();
        }

        function changeIncludeRelivePosts(shouldIncludeRelive) {
            if (shouldIncludeRelive === includeRelivePosts) {
                return;
            }

            includeRelivePosts = shouldIncludeRelive;
            saveIncludeRelivePreference();
            observer?.disconnect();
            observer = undefined;
            window.removeEventListener('scroll', checkSentinelPosition);
            container.replaceChildren(sentinel);
            sentinel.style.display = '';
            nextPostIndex = 0;
            isLoading = false;
            posts = [];
            sourcePosts = null;
            sortOptions.forEach(option => {
                option.disabled = true;
            });
            includeReliveToggle.disabled = true;
            fetchPosts();
        }

        async function fetchPosts() {
            const cachedState = readCachedState();
            setStatus(cachedState ? 'Obnavljanje objav ...' : 'Nalaganje objav ...');
            try {
                if (cachedState) {
                    sourcePosts = cachedState.posts;
                    posts = cachedState.posts;
                } else {
                    const response = await fetch(feedUrl);
                    if (!response.ok) {
                        throw new Error(`Failed to load ${feedUrl}: ${response.status}`);
                    }

                    const data = await response.json();
                    if (!Array.isArray(data.posts)) {
                        throw new Error('Explore posts feed has an invalid format');
                    }
                    sourcePosts = data.posts;
                    if (includeRelivePosts) {
                        if (!reliveFeedUrl) {
                            throw new Error('Relive posts feed URL is missing');
                        }
                        const reliveResponse = await fetch(reliveFeedUrl);
                        if (!reliveResponse.ok) {
                            throw new Error(`Failed to load ${reliveFeedUrl}: ${reliveResponse.status}`);
                        }
                        const reliveData = await reliveResponse.json();
                        if (!Array.isArray(reliveData.posts)) {
                            throw new Error('Relive posts feed has an invalid format');
                        }
                        sourcePosts = sourcePosts.concat(reliveData.posts);
                    }
                    posts = orderPosts(sourcePosts, sortMode);
                }

                if (!posts.length) {
                    sentinel.style.display = 'none';
                    setStatus('Ni objav za prikaz.');
                    return;
                }

                sortOptions.forEach(option => {
                    option.disabled = false;
                });
                if (includeReliveToggle) {
                    includeReliveToggle.disabled = false;
                }

                if (cachedState) {
                    restoreCachedState(cachedState);
                } else {
                    loadNextBatch();
                }

                observeNextBatch();
            } catch (error) {
                console.error('Explore posts error:', error);
                if (includeReliveToggle) {
                    includeReliveToggle.disabled = false;
                }
                setStatus('Objav trenutno ni mogoče naložiti. ');
                const retryButton = document.createElement('button');
                retryButton.type = 'button';
                retryButton.textContent = 'Poskusi znova';
                retryButton.addEventListener('click', fetchPosts, { once: true });
                status.appendChild(retryButton);
            }
        }

        window.addEventListener('pagehide', () => saveCachedState());
        fetchPosts();
    }

    function extractAndInsertPosts() {
        document.querySelectorAll('script').forEach(script => {
            var scriptContent = script.innerText;

            // Improved regex to correctly capture post titles inside `, ', or "
            var titleMatches = scriptContent.matchAll(/var\s+(postTitle\d+)\s*=\s*([`'"])(.*?)\2/g);

            for (let match of titleMatches) {
                var titleValue = match[3].trim(); // Ensure full title is captured
                var displayModeMatch = scriptContent.match(new RegExp('var\\s+displayMode' + match[1].replace(/\D/g, '') + '\\s*=\\s*([`\'"])(.*?)\\1'));
                var displayModeValue = displayModeMatch ? displayModeMatch[2].trim() : ""; // Default to empty if not found

                if (titleValue) {
                    postDetails.push({ title: titleValue, displayMode: displayModeValue });
                    console.log("Extracted Title:", titleValue, "| Display Mode:", displayModeValue);
                    insertPostContainer(titleValue, displayModeValue, script);
                }
            }
        });

        // Retrieve post by title or ID using JSON Feeds
        function getPostByTitle(postTitle, callback) {
            let apiUrl;
            const isNumeric = /^\d+$/.test(postTitle); // Check if it's purely numeric

            if (isBlogger) {
                if (isNumeric) {
                    // If postTitle is a number, treat it as a Post ID
                    apiUrl = `${WindowBaseUrl}/feeds/posts/default/${postTitle}?alt=json`;
                } else {
                    // Otherwise, search by title
                    apiUrl = `${WindowBaseUrl}/feeds/posts/default?q=${encodeURIComponent(postTitle)}&alt=json`;
                }
            } else {
                if (isNumeric) {
                    // If postTitle is a number, treat it as a Post ID
                    apiUrl = `${WindowBaseUrl}/data/posts/${postTitle}.json`;
                } else {
                    // Otherwise, search by title
                    apiUrl = `${WindowBaseUrl}/data/posts/${encodeURIComponent(postTitle)}.json`;
                }
            }

            fetch(apiUrl)
                .then(response => response.json())
                .then(data => {
                    if (isNumeric) {
                        // Fetching by ID (may return `entry` directly, not inside `feed`)
                        if (data.entry) {
                            callback(data.entry); // Return the single post
                        } else {
                            console.error("No post found for ID:", postTitle);
                            callback(null);
                        }
                    } else {
                        // Fetching by Title (must search inside `feed.entry`)
                        if (data.feed?.entry) {
                            let matchingEntry = data.feed.entry.find(entry => entry.title.$t === postTitle);
                            if (matchingEntry) {
                                callback(matchingEntry);
                            } else {
                                console.error("No post found for title:", postTitle);
                                callback(null);
                            }
                        } else {
                            console.error("No post entries found in feed.");
                            callback(null);
                        }
                    }
                })
                .catch(error => {
                    console.error("Error fetching post:", error);
                    callback(null);
                });
        }

        function insertPostContainer(postTitle, displayMode, scriptTag) {
          getPostByTitle(postTitle, function(post) {
            if (post) {
              var outerContainer = document.createElement('article');
              outerContainer.classList.add('my-post-outer-container');

              var postContainer = document.createElement('div');
              postContainer.classList.add('post');

              var postLink = document.createElement('a');
              postLink.classList.add('my-post-link');

              var publishedDate = new Date(post.published.$t);

              // Extract year and month
              var year = publishedDate.getUTCFullYear().toString();
              var month = (publishedDate.getUTCMonth() + 1).toString().padStart(2, '0');

              // Find the 'alternate' link from the feed
              var alternateLink = post.link.find(link => link.rel === 'alternate' && link.type === 'text/html');

              if (alternateLink && alternateLink.href) {
                // Replace domain part with your local WindowBaseUrl and adjust path to /data/posts/...
                const urlParts = new URL(alternateLink.href);
                const path = urlParts.pathname.replace(/^\/posts/, '/posts');
                var fullUrl = `${WindowBaseUrl}${path}`;
              } else {
                console.error("Alternate link not found in post.");
                return; // Exit early
              }

              postLink.href = fullUrl;


              // Set a meaningful aria-label for the link
              postLink.setAttribute('aria-label', `${post.title.$t}`);

              var titleContainer = document.createElement('div');
              titleContainer.classList.add('my-title-container');
              
              // Check if post.category exists and has elements
              if (post.category?.length > 0) {
                // Find a category starting with "1. "
                var titleLabel = post.category.find(category => category.term.startsWith("1. "));
                if (titleLabel) {
                  // Keep the full term including the prefix
                  var cleanTerm = titleLabel.term;

                  // Create the new label for "1. " category
                  var labelOne = document.createElement('a');
                  labelOne.classList.add('my-labels');
                  if (isBlogger) {
                    labelOne.href = WindowBaseUrl + '/search/label/' + encodeURIComponent(cleanTerm);
                  } else {
                    labelOne.href = WindowBaseUrl + '/search/labels/' + slugify(cleanTerm.replace(/^\d+\.\s*/, '')) + '/';
                  }
                  labelOne.textContent = cleanTerm.replace(/^\d+\.\s*/, '');

                  // Append the label to the tag container
                  titleContainer.appendChild(labelOne);
                }
              }

              var titleTitle = document.createElement('h2');
              titleTitle.classList.add('my-title');
              titleTitle.textContent = post.title.$t;

              var metaDataContainer = document.createElement('div');
              metaDataContainer.classList.add('my-meta-data');

              var authorDate = document.createElement('div');
              authorDate.classList.add('author-date');
              // var publishedDate = new Date(post.published.$t);
              var formattedDate = publishedDate.toLocaleDateString('sl-SI', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              });
              authorDate.textContent = /*'Objavil ' + author +*/ 'Dne ' + formattedDate;

              var thumbnailContainer = document.createElement('div');
              thumbnailContainer.classList.add('my-thumbnail');
              thumbnailContainer.id = 'post-snippet-' + post.id.$t;

              var thumbnail = document.createElement('div');
              thumbnail.classList.add('my-snippet-thumbnail');

            var thumbnailImg = document.createElement('img');
            thumbnailImg.alt = `Thumbnail image for post: ${post.title.$t}`;  // Descriptive alt text
            // Use WebP format (-rw) and resize image to s800 for better performance and compatibility
            thumbnailImg.src = post.media$thumbnail.url.replace(/\/s\d+(?:-w\d+-h\d+)?-c\//, '/s600-rw/');
              var linkElement = document.createElement('a');
              linkElement.href  = fullUrl;
              
              // Set aria-label for the link
              linkElement.setAttribute('aria-label', `${post.title.$t}`);
              
              // Check if post.category exists and has elements
              if (post.category?.length > 0) {
                // Check if there's a category starting with "6. "
                var sixCategory = post.category.find(category => category.term.startsWith("6. "));
                if (sixCategory) {
                  // Keep the full term including the prefix
                  var cleanTerm = sixCategory.term;

                  // Create the new tag container
                  var tagContainer = document.createElement('div');
                  tagContainer.classList.add('my-tag-container');

                  // Create the new label for "6. " category
                  var labelSix = document.createElement('a');
                  labelSix.classList.add('my-labels', 'label-six');
                  if (isBlogger) {
                    labelSix.href = WindowBaseUrl + '/search/label/' + encodeURIComponent(cleanTerm);
                  } else {
                    labelSix.href = WindowBaseUrl + '/search/labels/' + slugify(cleanTerm.replace(/^\d+\.\s*/, '')) + '';
                  }
                  labelSix.textContent = cleanTerm.replace(/^\d+\.\s*/, '');

                  // Append the label to the tag container
                  tagContainer.appendChild(labelSix);

                  // Append the tag container to the post container
                  postContainer.appendChild(tagContainer);
                }
              }

              // Only add the `separator` container if displayMode is NOT 'alwaysVisible'
              if (displayMode !== 'alwaysVisible') {
                var wrapperContainer = document.createElement('div');
                wrapperContainer.classList.add('separator');
                wrapperContainer.style.display = 'none';
                wrapperContainer.appendChild(outerContainer);
                scriptTag.parentNode.insertBefore(wrapperContainer, scriptTag.nextSibling);
              } else {
                scriptTag.parentNode.insertBefore(outerContainer, scriptTag.nextSibling);
              }

              // Append all other elements
              outerContainer.appendChild(postContainer);
              postContainer.appendChild(postLink);
              postLink.appendChild(titleContainer);
              titleContainer.appendChild(titleTitle);
              postContainer.appendChild(metaDataContainer);
              metaDataContainer.appendChild(authorDate);
              postContainer.appendChild(thumbnailContainer);
              thumbnailContainer.appendChild(thumbnail);
              thumbnail.appendChild(thumbnailImg);
              postContainer.appendChild(linkElement);

              console.log(`Inserted ${displayMode} post: ${postTitle}`);
            } else {
              console.error(`No post found for title: ${postTitle}`);
            }
          });
        }

        function slugify(text) {
          return text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/ß/g, 'ss')  // important to replicate python-slugify
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
        }
    }


    function init(options = {}) {
        const settings = { ...defaults, ...options };
        WindowBaseUrl = settings.WindowBaseUrl;
        isBlogger = settings.isBlogger;

        if (document.getElementById('explorePostsContainer')) {
            initExplorePosts();
        } else {
            extractAndInsertPosts();
        }
    }

    // Expose the init function
    window.MyPostContainerModule = { init };

})();
