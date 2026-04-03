var gulp = require('gulp');
var replace = require('gulp-replace');
var copydir = require('copy-dir');

gulp.task('backup-src', function () {
  return copydir.sync('./src', './src-backup');
});
gulp.task('replace-line-breaks', ['backup-src'], function () {
  return gulp.src(['./src/**/*.ts'])
    .pipe(replace(/\n/g, "// line break"))
    .pipe(gulp.dest('./src'));
});
gulp.task('remove-cordova-only', ['replace-line-breaks'], function () {
  return gulp.src(['./src/**/*.ts'])
    .pipe(replace(/\/\/ CordovaOnly.+?(?=\/\/ CordovaOnly)\/\/ CordovaOnly/g, ''))
    .pipe(gulp.dest('./src'));
});
gulp.task('remove-browser-only', ['replace-line-breaks'], function () {
  return gulp.src(['./src/**/*.ts'])
    .pipe(replace(/\/\/ BrowserOnly.+?(?=\/\/ BrowserOnly)\/\/ BrowserOnly/g, ''))
    .pipe(gulp.dest('./src'));
});
gulp.task('remove-browser-remove', ['remove-cordova-only'], function() {
  return gulp.src(['./src/**/*.ts'])
  .pipe(replace(/\/\/ BrowserRemove\/\/ line break.+?(?=\/\/ line break)/g, ''))
  .pipe(gulp.dest('./src'));
});
gulp.task('remove-cordova-remove', ['remove-browser-only'], function() {
  return gulp.src(['./src/**/*.ts'])
  .pipe(replace(/\/\/ CordovaRemove\/\/ line break.+?(?=\/\/ line break)/g, ''))
  .pipe(gulp.dest('./src'));
});
gulp.task('add-line-breaks-www', ['remove-browser-remove'], function () {
  return gulp.src(['./src/**/*.ts'])
    .pipe(replace(/\/\/ line break/g, '\n'))
    .pipe(gulp.dest('./src'));
});
gulp.task('add-line-breaks-cordova', ['remove-cordova-remove'], function () {
  return gulp.src(['./src/**/*.ts'])
    .pipe(replace(/\/\/ line break/g, '\n'))
    .pipe(gulp.dest('./src'));
});
gulp.task('restore-src-folder', function () {
  return copydir.sync('./src-backup', './src');
});

gulp.task('replace-line-breaks-html', ['add-line-breaks-cordova'], function () {
  return gulp.src(['./src/index.html'])
    .pipe(replace(/\n/g, "// line break"))
    .pipe(gulp.dest('./src'));
});
gulp.task('remove-browser-only-html', ['replace-line-breaks-html'], function () {
  return gulp.src(['./src/index.html'])
    .pipe(replace(/<!-- BrowserOnly -->.+?(?=<!-- BrowserOnly -->)<!-- BrowserOnly -->/g, ''))
    .pipe(gulp.dest('./src'));
});
gulp.task('add-line-breaks-cordova-html', ['remove-browser-only-html'], function () {
  return gulp.src(['./src/index.html'])
    .pipe(replace(/\/\/ line break/g, '\n'))
    .pipe(gulp.dest('./src'));
});

gulp.task('replace-line-breaks-cordova-html', ['add-line-breaks-www'], function () {
  return gulp.src(['./src/index.html'])
    .pipe(replace(/\n/g, "// line break"))
    .pipe(gulp.dest('./src'));
});
gulp.task('remove-cordova-only-html', ['replace-line-breaks-cordova-html'], function () {
  return gulp.src(['./src/index.html'])
    .pipe(replace(/<!-- CordovaOnly -->.+?(?=<!-- CordovaOnly -->)<!-- CordovaOnly -->/g, ''))
    .pipe(gulp.dest('./src'));
});
gulp.task('add-line-breaks-www-html', ['remove-cordova-only-html'], function () {
  return gulp.src(['./src/index.html'])
    .pipe(replace(/\/\/ line break/g, '\n'))
    .pipe(gulp.dest('./src'));
});

gulp.task('build-www', ['add-line-breaks-www-html']);
gulp.task('build-cordova', ['add-line-breaks-cordova-html']);
gulp.task('restore-src', ['restore-src-folder']);
